/**
 * Was ein Film über seine Schauplätze hinaus zeigt: zusätzliche Figuren, Kulissenteile und Lampen, Versatz für vorhandene Darsteller, Lichtstimmung und Treiben.
 * Eine Truppe gehört zu einer Filmbühne. Sie rechnet nach dem Schauplatz und lässt ihn sonst, wie er ist.
 */
import * as THREE from 'three';
import type { FilmCast } from '../../contracts/film';
import type { Actor, FigureLook } from '../../contracts/sim';
import { THEMES, type Theme } from '../../render/environment/theme';
import { figureModelSteps } from '../../render/figures';
import type { Steps } from '../../render/figures/core/tables';
import { RiggedFigure } from '../../render/figures/figure';
import { hasFigure } from '../../render/figures/packs';
import type { Drift } from '../../render/film/bits';
import * as MOODS from '../../render/film/moods';
import type { FilmSet } from '../../render/film/sets/common';
import type { Puppet } from '../../render/film/puppet';
import type { FilmStage, Mood } from '../../render/film/stage';
import { propGeometry } from '../../render/props';
import { planOf, planSteps } from '../../render/props/plans';
import { Classes, Companions } from '../../sim/registry';
import { isCat } from '../shape/clips';
import { isOwn } from '../shape/effects';
import { FilmFx } from '../view/effects/film';
import { type LightId, type Reel, type RoleDoc, forbiddenRole, levelAt, saying, weightAt } from '../shape/cutscenes';
import { valuesAt } from '../shape/keys';
import { airShift, hasParts, holdAt, isMoved, wayAt } from '../shape/poses';
import { readAir, writeAir } from './air';
import type { Motion } from './clips';
import type { PartRig } from './parts/play';
import { nameOf } from '../../render/figures/anim/gaits';
import { type Seen, layFace, layMien, layPoses } from './limbs';
import { costumeOf } from './costume';
import { type Doll, Lead, leadFrom } from './lead';
import type { Local } from './skeleton';
import { Speech } from './speech';
import { Subject, loosen, settle } from './subject';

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
interface Live { doc: RoleDoc; sig: string; root: THREE.Object3D; fig: RiggedFigure | null; act: Subject | null; /** Größe der getragenen Gestalt, darauf kommt die aus dem Film */ size?: number; lamp: THREE.PointLight | null; doing: number; seen: boolean; at: number; cat: boolean; /** Überblenden aus der vorigen Bewegung: Haltung davor und was noch bleibt (s) */ mix: { q: THREE.Quaternion[]; p: THREE.Vector3[]; left: number; all: number } | null; /** Lage in der laufenden Bewegung (s) */ u: number; free(): void }
interface Shift { o: THREE.Object3D; p: THREE.Vector3; /** Drehung als Winkel: Aus einem Quaternion zurückgerechnet zeigte `rotation.y` jenseits von 90° woandershin, und der Darsteller liefe rückwärts */ q: THREE.Euler; s: THREE.Vector3; visible: boolean; fig: RiggedFigure | null }
const e = new THREE.Euler(), q = new THREE.Quaternion(), qb = new THREE.Quaternion(), tint = new THREE.Color(), v = new THREE.Vector3(), vb = new THREE.Vector3(), m4 = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
const turnE = (v: readonly number[]) => e.set(v[0]! * DEG, v[1]! * DEG, v[2]! * DEG, 'YXZ');
let count = 0;

export class Troupe {
  private live = new Map<string, Live>(); private lent: Shift[] = []; private asked: [Mood, Mood, number] | null = null; private told = false; private plain: FilmStage['mood']; private outs = new Map<string, { base: number; out: number }>(); private t = NaN; /** Rollen, die sich nicht bauen ließen, mit dem Grund */ readonly failed = new Map<string, string>(); private speech = new Speech(); gone = false; /** eigene Effekte */ private sparks: FilmFx; /** geführte Darsteller des Schauplatzes, je Schauplatz und Nummer */ private leads = new Map<string, Lead>(); /** Probe im Editor: Diese Figur (Rolle oder Verweis) zeigt eine Bewegung, während der Film steht. `dt` = seit dem letzten Bild, `fresh` = von vorn */ trial: { who: string; move: string; take: number; dt: number; fresh: boolean } | null = null;
  /** Der Editor sieht hier die Haltung einer Rolle, ehe die eigene darüberkommt */ probe: ({ /** Rolle, oder Verweis eines Darstellers, den noch keine trägt */ id: string } & Seen) | null = null; private readonly tag = `film${++count}`; private hooked = false; /** Figuren mit eigener Haltung in diesem Bild */ private worn: RiggedFigure[] = []; private paced = new Map<Puppet, { own: Pace; now: number | null }>(); private air: number[] | null = null; private now: { r: Reel; key: string; set: FilmSet } | null = null;
  constructor(readonly st: FilmStage, private cast: FilmCast, private motion: Motion) {
    this.sparks = new FilmFx(st);
    this.plain = st.mood.bind(st); st.mood = (a, b = a, k = 0) => { this.asked = [a, b, k]; this.told = true; this.plain(a, b, k); }; st.own(this);
  }
  /** Baut, was die Rollen brauchen, und räumt weg, was keine mehr braucht. */
  *build(roles: readonly RoleDoc[]): Steps {
    for (const [id, l] of this.live) { const r = roles.find((x) => x.id === id); if (!r || sigOf(r) !== l.sig) this.drop(id); }
    for (const r of roles) { if (r.kind === 'part' || this.live.has(r.id) || this.gone) continue; try { const l = yield* this.raise(r); if (this.gone) { l.free(); return; } this.live.set(r.id, l); this.failed.delete(r.id); this.t = NaN; } catch (x) { this.failed.set(r.id, x instanceof Error ? x.message : String(x)); console.warn('Film: Darsteller', r.name, x); } yield; }
  }
  /** Fehlt noch etwas? */ lacks(roles: readonly RoleDoc[]) { return roles.some((r) => r.kind !== 'part' && this.live.get(r.id)?.sig !== sigOf(r) && !this.failed.has(r.id)) || [...this.live.keys()].some((id) => !roles.some((r) => r.id === id)); }
  private *raise(r: RoleDoc): Steps<Live> {
    const { st } = this, base = { doc: r, sig: sigOf(r), doing: -2, seen: false, at: NaN, cat: false, mix: null, u: 0 };
    if (r.kind === 'lamp') { const lamp = new THREE.PointLight('#ffb35c', 0, r.reach ?? 9, 1.7); st.scene.add(lamp); return { ...base, root: lamp, fig: null, act: null, lamp, free: () => { st.scene.remove(lamp); lamp.dispose(); } }; }
    if (r.kind === 'prop') { const part = planOf(r.ref); if (part) yield* planSteps([part]); const m = new THREE.Mesh(propGeometry(r.ref, r.variant ?? 0, themeOf(r.theme)), st.mat); m.castShadow = m.receiveShadow = true; m.visible = false; st.scene.add(m); return { ...base, root: m, fig: null, act: null, lamp: null, free: () => { st.scene.remove(m); } }; }
    const c = this.cast, worn = costumeOf(r.ref), who = r.ref === 'hero' ? { id: c.hero.classId as string, look: c.hero.look } : r.ref === 'mate' ? (c.mate ? { id: c.mate.defId, look: c.mate.look } : null) : { id: worn.model, look: lookOf(worn.model) }; if (!who) throw new Error('In dieser Gruppe geht niemand mit.'); if (!hasFigure(who.id)) throw new Error(`Die Figur „${who.id}“ gibt es nicht.`);
    const fig = new RiggedFigure(this.speech.model(r.id, yield* figureModelSteps(who.id, who.look, 1)), st.d.q, who.look?.tint ?? ''), act = new Subject(fig, /* Art und Farbe eigener Gegner malt ihr Zustand auf die Figur, wie im Spiel */ worn.kind ? { kind: 'enemy', defId: worn.kind as Actor['defId'] } : {}, this.motion); fig.root.matrixAutoUpdate = true; fig.root.rotation.order = 'YXZ'; /* sonst läse sie ihre Richtung jenseits von 90° falsch und ginge seitwärts */ fig.root.visible = false; st.scene.add(fig.root); return { ...base, root: fig.root, fig, act, size: worn.scale, lamp: null, cat: isCat(who.id), free: () => { act.dispose(); st.scene.remove(fig.root); fig.dispose(); } };
  }
  private drop(id: string) { const l = this.live.get(id); if (!l) return; l.free(); this.live.delete(id); }
  /** Darsteller einer Rolle, solange er im Bild ist */ rootOf(id: string): THREE.Object3D | null { const l = this.live.get(id); return l?.seen ? l.root : null; }
  figureOf(id: string): RiggedFigure | null { return this.live.get(id)?.fig ?? null; }

  /** Vor dem Schauplatz: alles Verschobene steht wieder dort, wo er es kennt. */
  before() {
    this.told = false; for (const s of this.lent.splice(0).reverse()) { s.o.position.copy(s.p); s.o.rotation.copy(s.q); s.o.scale.copy(s.s); s.o.visible = s.visible; } for (const f of this.worn.splice(0)) { this.motion.forced.delete(f); this.motion.late.delete(f); this.motion.staged.delete(f); } for (const p of this.paced.values()) p.now = null; if (this.air) { writeAir(this.st, this.air); this.air = null; }
    this.now = null;
  }
  /** Unmittelbar vor dem Schauplatz `key`: Wen führt der Film zur Zeit `t` selbst? */
  guide(r: Reel, key: string, set: FilmSet, t: number) {
    const want = new Map<string, number>(), nr = (ref: string) => (ref.slice(0, ref.lastIndexOf('|')) === key && ref[ref.lastIndexOf('|') + 1] === 'p' ? Number(ref.slice(ref.lastIndexOf('|') + 2)) : -1); for (const d of r.roles) if (d.kind === 'part' && !d.mute && t >= d.at && t < d.to && t >= leadFrom(d) && nr(d.ref) >= 0) want.set(d.ref, nr(d.ref)); if (this.trial && nr(this.trial.who) >= 0) want.set(this.trial.who, nr(this.trial.who));
    for (const [ref, l] of this.leads) if (!want.has(ref)) { l.free(); this.leads.delete(ref); } if (!want.size) return; const { figures } = partsOf(set); for (const [ref, i] of want) { const doll = figures[i]?.doll; if (!doll) continue; const l = this.leads.get(ref); if (l) l.hold(); else this.leads.set(ref, new Lead(doll, this.motion)); }
  }
  /** … und was seine übrigen Darsteller in diesem Bild anders machen: Sie rechnen ihre Haltung gleich mit dem Schauplatz. */
  ready(r: Reel, key: string, set: FilmSet, t: number) {
    this.now = { r, key, set }; if (this.anew) { this.anew = false; for (const p of partsOf(set).figures) if (p.fig) { settle(p.fig); this.calmed.add(p.fig); } } /* Beim Nachrechnen wird nichts gezeichnet, und ungesehen rechnen Figuren nur jedes vierte Bild. Hier rechnen alle jedes: Sonst stünden sie bei jedem Mal etwas anders. */ for (const f of this.calmed) f.awake(); const need = r.roles.some((x) => x.acts.some((a) => a.clip) || isMoved(x) || hasParts(x) || x.acts.some((a) => a.fade)) || !!this.probe; if (need !== this.hooked) this.motion.hook((this.hooked = need), this.tag);
    for (const d of r.roles) { if (d.kind !== 'part' || !this.onStage(d, key, t) || this.leads.has(d.ref)) continue; const p = this.partOf(d.ref, set); if (!p?.fig || (isCat(p.key) && forbiddenRole(d, true))) continue; this.force(p.fig, d, t, isCat(p.key)); this.dress(p.fig, d, t, null); this.stride(p, d, t); }
  }
  private onStage(d: RoleDoc, key: string, t: number) { return !d.mute && t >= d.at && t < d.to && d.ref.slice(0, d.ref.lastIndexOf('|')) === key; }
  private partOf(ref: string, set: FilmSet): Part | undefined { const i = ref.lastIndexOf('|'), l = partsOf(set); return (ref[i + 1] === 'p' ? l.figures : l.things)[Number(ref.slice(i + 2))]; }
  /** Haltungen, Mimik und Blick; laufen nach allen Clips mit der Rechnung der Figur */
  private dress(fig: RiggedFigure, d: RoleDoc, t: number, l: Pick<Live, 'mix'> | null) {
    this.worn.push(fig); if (d.parts?.length && !isCat(nameOf(fig.model.key))) { this.motion.staged.set(fig, { id: 'film', tracks: d.parts, t, w: 1, fixed: true }); this.motion.partsOf(fig, true).other = (who) => this.actor(who); } else this.motion.staged.delete(fig); const seen = this.probe?.id === d.id && this.probe.before.q.length === fig.S.n ? this.probe : null; if (!isMoved(d) && !seen && !l?.mix) { this.motion.late.delete(fig); return; }
    this.motion.late.set(fig, (L, f) => { if (l?.mix) blendIn(L, l.mix); layPoses(L, d.poses ?? [], t, seen); if (d.mien?.length) layMien(f, d.mien, t); if (d.face?.length) layFace(L, f, d.face, t, (id) => this.place(id), this.speech.now(d.kind === 'part' ? d.ref : d.id)); });
  }
  /** Figur einer Rolle, an der ein fremdes Teil hängt */ private actor(who: string): { fig: RiggedFigure; rig: PartRig } | null { const n = this.now, d = n?.r.roles.find((x) => x.id === who); if (!n || !d) return null; const fig = d.kind === 'part' ? this.partOf(d.ref, n.set)?.fig ?? null : this.figureOf(who); return fig ? { fig, rig: this.motion.partsOf(fig, true) } : null; }
  /** Ort eines Blickziels: die Kamera oder der Kopf einer Rolle */
  private place(id: string): THREE.Vector3 | null {
    if (id === 'camera') return vb.setFromMatrixPosition(this.st.camera.matrixWorld); const n = this.now, d = n?.r.roles.find((x) => x.id === id); if (!n || !d) return null; const part = d.kind === 'part' ? this.partOf(d.ref, n.set) : null, fig = part ? part.fig : this.figureOf(id), o = part ? part.o : this.live.get(id)?.root; if (!o) return null; o.updateWorldMatrix(true, false); const h = fig?.S.rig.index.get('head');
    return fig && h !== undefined ? fig.boneWorld(h, vb, 0, fig.S.rig.body.head * 0.5, 0) : vb.setFromMatrixPosition(o.matrixWorld);
  }
  /** Wer einen anderen Weg geht als im Schauplatz, setzt seine Füße danach: Zweibeiner über den Gang ihrer Rolle, die übrigen über den Weg, den sie von sich selbst sehen. */
  private stride(p: Part, d: RoleDoc, t: number) {
    const own = d.way?.keys.find((k) => k.prop === 'pos')?.keys, from = d.way?.base.find((k) => k.prop === 'pos')?.keys; if (!own?.length || !from?.length || !p.fig) return; const at = (k: typeof own, x: number) => valuesAt(k, x), h = 1 / 30, a = at(own, t - h), b = at(own, t + h), c = at(from, t - h), e2 = at(from, t + h), diff = Math.hypot(b[0]! - a[0]! - e2[0]! + c[0]!, b[2]! - a[2]! - e2[2]! + c[2]!) / (2 * h); if (diff < 0.02) return;
    const pup = (this.now!.set as unknown as { cast?: Puppet[] }).cast?.find((x) => x.fig === p.fig); if (p.fig.S.rig.kind === 'biped' && pup) { let x = this.paced.get(pup); if (!x) { const own2 = (pup as unknown as { role: { pace?: Pace } }).role.pace, n = { own: own2, now: null as number | null }; this.paced.set(pup, (x = n)); /* Den Ort führt weiter der Schauplatz, nur die Beine bekommen das neue Tempo */ pup.cast({ pace: (y) => (n.now !== null && this.motion.running(pup.fig) ? n.now : own2?.(y) ?? 0) }); } x.now = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!) / (2 * h); if (!this.hooked) this.motion.hook((this.hooked = true), this.tag); }
    else { const last = (p.fig as unknown as { last?: THREE.Vector3 }).last, dt = t - this.t; if (last && !Number.isNaN(last.x) && dt > 0 && dt < 0.4) { const [ox, oz] = [0, 2].map((i) => at(own, t)[i]! - at(from, t)[i]! - at(own, this.t)[i]! + at(from, this.t)[i]!) as [number, number]; last.x -= ox; last.z -= oz; } }
  }
  /** Nach dem Schauplatz `key`. `t` = Filmzeit, `live` = immer laufende Zeit, `bare` = leere Kulisse ohne diese Teile */
  after(r: Reel, key: string, set: FilmSet, t: number, dt: number, live: number, bare?: readonly number[]) {
    if (bare) this.clear(set, bare); for (const c of r.captions) if (c.role) this.speech.say(c.role, saying(r, c.role, t));
    const jump = !(t >= this.t - 1e-6 && t - this.t < 0.4), step = jump ? 0 : t - this.t; this.t = t; void dt; this.shine(r, t); this.light(r, t); let halo = 0; const { st } = this;
    for (const l of this.live.values()) { const d = r.roles.find((x) => x.id === l.doc.id); if (d) l.doc = d; const on = !!d && !d.mute && t >= d.at && t < d.to && !(l.cat && forbiddenRole(d, true)); if (!on) { l.root.visible = false; l.seen = false; continue; } const was = l.seen; l.seen = true; this.stand(l, t); if (l.act) this.play(l, t, jump || !was ? null : step); if (l.lamp) { const [cr, cg, cb2] = value(d, 'color', t, [1, 0.7, 0.36, 1]), k = value(d, 'opacity', t, [1])[0]!, size = value(d, 'scale', t, [1])[0]!; l.lamp.color.setRGB(cr!, cg!, cb2!, THREE.SRGBColorSpace); l.lamp.intensity = 14 * k; l.lamp.distance = d.reach ?? 9; if (halo < 12) st.lights.set(25 - halo++, l.root.position.x, l.root.position.y, l.root.position.z, 0.45 * size, `#${tint.copy(l.lamp.color).getHexString()}`, Math.min(1.4, k)); } }
    const extra: RoleDoc[] = this.trial && this.leads.has(this.trial.who) && !r.roles.some((d) => d.ref === this.trial!.who && t >= d.at && t < d.to) ? [{ id: '', kind: 'part', ref: this.trial.who, name: '', at: 0, to: Infinity, tracks: [], acts: [] }] : []; for (const d of [...r.roles, ...extra]) {
      if (d.kind !== 'part' || !this.onStage(d, key, t)) continue; const p = this.partOf(d.ref, set); if (!p || (isCat(p.key) && forbiddenRole(d, true))) continue; const { o } = p, lend = this.lend; lend(o, p.fig); o.updateMatrix(); const back = o.matrix.clone().invert();
      const pos = value(d, 'pos', t, [0, 0, 0]).slice(), rot = value(d, 'rot', t, [0, 0, 0]), wp = wayAt(d, 'pos', t), wr = wayAt(d, 'rot', t); /* ein eigener Weg wirkt als Unterschied zu dem des Schauplatzes */ if (wp) wp.want.forEach((x, c) => { pos[c]! += x - wp.have[c]!; }); if (wr && wr.want.some((x, c) => Math.abs(x - wr.have[c]!) > 1e-6)) qb.setFromEuler(turnE(wr.have)).invert().multiply(q.setFromEuler(turnE(wr.want))); else qb.identity(); const size = value(d, 'scale', t, [1])[0]!; o.position.x += pos[0]!; o.position.y += pos[1]!; o.position.z += pos[2]!; o.quaternion.multiply(qb.multiply(q.setFromEuler(e.set(rot[0]! * DEG, rot[1]! * DEG, rot[2]! * DEG, 'YXZ')))); o.scale.multiplyScalar(Math.max(0.001, size)); if (value(d, 'visible', t, [1])[0]! < 0.5) o.visible = false; o.updateMatrix(); const lead = this.leads.get(d.ref); if (lead && p.fig) { for (const h of p.held) lend(h, null); lead.size(Math.max(0.001, size)); this.play({ doc: d, fig: p.fig, act: lead.act, cat: isCat(p.key), get doing() { return lead.doing; }, set doing(x) { lead.doing = x; }, get mix() { return lead.mix; }, set mix(x) { lead.mix = x; }, get u() { return lead.u; }, set u(x) { lead.u = x; } }, t, jump || lead.doing === -2 ? null : step); lead.carry(); if (!o.visible) for (const h of p.held) h.visible = false; continue; } if (p.held.length) { const by = back.premultiply(o.matrix); for (const h of p.held) { if (h.parent !== o.parent) continue; lend(h, null); h.updateMatrix(); h.matrix.premultiply(by).decompose(h.position, h.quaternion, h.scale); if (!o.visible) h.visible = false; } } /* Freie Teile stehen im Raum: Hat der Film die Figur versetzt, rechnen sie noch einmal mit ihrem wirklichen Ort */ const was = this.lent.find((x) => x.o === o); if (p.fig && this.motion.staged.has(p.fig) && was && !(was.p.equals(o.position) && was.s.equals(o.scale) && was.q.equals(o.rotation))) this.motion.again(p.fig);
    }
    for (const f of this.worn) if (this.motion.staged.has(f)) this.motion.partsOf(f)?.settle(); this.hand(r, key, set, t);
  }
  /** Gegenstände in Händen: nach allen Figuren, denn sie hängen an deren Haltung */
  private hand(r: Reel, key: string, set: FilmSet, t: number) {
    for (const d of r.roles) {
      const h = holdAt(d, t); if (!h || d.mute || t < d.at || t >= d.to || (d.kind === 'part' && !this.onStage(d, key, t))) continue; const o = d.kind === 'part' ? this.partOf(d.ref, set)?.o : this.live.get(d.id)?.root; if (!o) continue; const to = this.grip(r, set, h.by, h.hand, h.off, h.rot, m4); if (!to) continue;
      if (d.kind === 'part') this.lent.push({ o, p: o.position.clone(), q: o.rotation.clone(), s: o.scale.clone(), visible: o.visible, fig: null }); if (o.parent) { o.parent.updateWorldMatrix(true, false); to.premultiply(new THREE.Matrix4().copy(o.parent.matrixWorld).invert()); } const p = new THREE.Vector3(), turn = new THREE.Quaternion(); to.decompose(p, turn, v);
      const k = h.fade > 0 ? Math.min(1, (t - h.at) / h.fade) : 1; if (k < 1) { /* aus der vorigen Hand oder von dort, wo er lag */ const was = d.holds!.find((x) => Math.abs(x.to - h.at) < 0.02 && x !== h), a = was && this.grip(r, set, was.by, was.hand, was.off, was.rot, new THREE.Matrix4()); if (a) { if (o.parent) a.premultiply(new THREE.Matrix4().copy(o.parent.matrixWorld).invert()); const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(); a.decompose(p1, q1, v); o.position.copy(p1); o.quaternion.copy(q1); } const s = k * k * (3 - 2 * k); o.position.lerp(p, s); o.quaternion.slerp(turn, s); } else { o.position.copy(p); o.quaternion.copy(turn); } o.updateMatrix();
    }
    /* Auch wer schon zum Schauplatz gehört, bewegt beim Sprechen den Mund */ for (const c of r.captions) if (c.role?.startsWith(`${key}|p`)) { const fig = this.partOf(c.role, set)?.fig; if (fig) this.speech.teach(c.role, fig); }
  }
  /** Lage eines gehaltenen Gegenstands in der Welt; null = die Figur ist nicht da */
  grip(r: Reel, set: FilmSet, by: string, hand: 'R' | 'L' | 'head', off: readonly number[], rot: readonly number[], out: THREE.Matrix4): THREE.Matrix4 | null {
    const d = r.roles.find((x) => x.id === by), f = !d ? null : d.kind === 'part' ? this.partOf(d.ref, set)?.fig ?? null : this.live.get(by)?.fig ?? null; if (!f || !f.root.visible) return null; const S = f.S, quad = S.rig.kind === 'quad', i = S.rig.index.get(hand === 'head' || quad ? 'head' : `wpn${hand}`) ?? S.rig.index.get(`hand${hand}`); if (i === undefined) return null; f.root.updateWorldMatrix(true, false); const at = f.boneWorld(i, new THREE.Vector3(), off[0]!, off[1]!, off[2]!), turn = f.root.getWorldQuaternion(new THREE.Quaternion()).multiply(S.q[i]!).multiply(q.setFromEuler(e.set(rot[0]! * DEG, rot[1]! * DEG, rot[2]! * DEG, 'YXZ'))); return out.compose(at, turn, ONE);
  }
  private lend = (x: THREE.Object3D, fig: RiggedFigure | null) => { this.lent.push({ o: x, p: x.position.clone(), q: x.rotation.clone(), s: x.scale.clone(), visible: x.visible, fig }); };
  /** Leere Kulisse: Ihre Darsteller samt dem, was sie tragen, treten ab. Die Kater nicht. */
  private clear(set: FilmSet, without: readonly number[]) { const l = partsOf(set), off = (o: THREE.Object3D | undefined) => { if (!o) return; this.lend(o, null); o.visible = false; }; for (const p of l.figures) if (!isCat(p.key)) { off(p.o); p.held.forEach(off); } for (const n of without) off(l.things[n]?.o); }
  private stand(l: Live, t: number) {
    const { doc: d, root: o } = l, p = value(d, 'pos', t, [0, 0, 0]), r = value(d, 'rot', t, [0, 0, 0]), s = value(d, 'scale', t, [1])[0]!; o.position.set(p[0]!, p[1]!, p[2]!); o.quaternion.setFromEuler(e.set(r[0]! * DEG, r[1]! * DEG, r[2]! * DEG, 'YXZ')); if (!l.lamp) o.scale.setScalar(Math.max(0.001, s)); /* Die Figur setzt ihren Maßstab beim Bewegen selbst */ if (l.act) l.act.actor.scale = Math.max(0.001, s * (l.size ?? 1)); o.visible = value(d, 'visible', t, [1])[0]! >= 0.5;
  }
  /** `step` null = frisch hinstellen, sonst so viel weiter */
  private play(l: Pick<Live, 'doc' | 'fig' | 'act' | 'cat' | 'doing' | 'mix' | 'u'>, t: number, step: number | null) {
    const { trial } = this; if (trial && trial.who === (l.doc.kind === 'part' ? l.doc.ref : l.doc.id)) { const act = l.act!; this.motion.forced.delete(l.fig!); if (trial.fresh || step === null) { trial.fresh = false; act.place(trial.move, trial.take, 0); } else if (trial.dt > 0) act.advance(trial.dt); trial.dt = 0; l.doing = -1; return; }
    const { doc: d } = l, act = l.act!, fig = l.fig!, i = activeAct(d, t, (a) => !!a.move), a = i < 0 ? null : d.acts[i]!, move = a?.move ?? 'idle', take = a?.take ?? 0, k = a?.speed ?? 1, from = a?.skip ?? 0, dt = step === null ? 0 : step * k;
    this.force(fig, d, t, l.cat); const switched = i !== l.doing; /* auch vom Spiel des Schauplatzes in die erste eigene Bewegung */ if ((step !== null || (l.doing === -2 && !Number.isNaN(this.t) && t > d.at + 0.02)) && switched && a?.fade) { const L = this.motion.localOf(fig); L.read(); l.mix = { q: L.q.map((x) => x.clone()), p: L.p.map((x) => x.clone()), left: a.fade, all: a.fade }; } else if (l.mix && (step === null || (l.mix.left -= step) <= 0)) l.mix = null; this.dress(fig, d, t, l);
    if (step === null || (switched && from > 0)) { l.u = a ? from + (t - a.at) * k : Math.min(1, t - d.at); if (a?.loop) { act.go(move, take); const len = act.lasts; if (len) l.u %= len; } act.place(move, take, l.u); if (step !== null) act.refresh(); }
    else { if (switched) { act.go(move, take); l.u = 0; } const len = a?.loop ? act.lasts : null; if (len && l.u + dt >= len) { act.go(move, take); l.u -= len; } l.u += dt; if (dt > 0) act.advance(dt); else act.refresh(); } l.doing = i;
  }
  /** Eigene Clips über der Haltung; an den Rändern des Blocks blenden sie ein und aus */
  private force(fig: RiggedFigure, d: RoleDoc, t: number, cat: boolean) {
    const l = d.acts.flatMap((a) => { const c = a.clip ? this.motion.docs[a.clip] : null; if (!c || t < a.at || t >= a.at + a.dur || (cat && (c.target.kind !== 'figure' || !isCat(c.target.figure)))) return []; const own = t - a.at, u = c.clock === 'sec' ? own : (own / a.dur) * c.dur, w = Math.min(1, c.fadeIn > 0 ? own / c.fadeIn : 1, c.fadeOut > 0 ? (a.dur - own) / c.fadeOut : 1); return [{ doc: c, t: c.loop ? u % c.dur : Math.min(u, c.dur), w: Math.max(0, w) }]; }); if (l.length) { this.motion.forced.set(fig, l); this.worn.push(fig); } else this.motion.forced.delete(fig);
  }
  private light(r: Reel, t: number) {
    const { st } = this, m = r.moods.filter((x) => t >= x.at && t < x.to), last = this.asked, on = !!last && m.length > 0, dim = (Object.keys(r.light) as LightId[]).some((k) => r.light[k].length); if (!on && !dim && !this.outs.size && !r.drifts.length) return; if (last && (!this.told || on)) { let now = blend(last[0], last[1], last[2]); for (const x of m) { const to = moodOf(x.mood); if (to) now = blend(now, to, weightAt(x, t)); } if (on) this.plain(now); else this.plain(...last); }
    const f = (k: LightId) => Math.max(0, levelAt(r.light[k], t, 1)), set = (o: object, key: string, id: string, k: number) => { const x = o as Record<string, number>, had = this.outs.get(id), base = had && x[key] === had.out ? had.base : x[key]!; if (k === 1) { if (had) { x[key] = base; this.outs.delete(id); } return; } this.outs.set(id, { base, out: (x[key] = base * k) }); };
    set(st.sun, 'intensity', 'sun', f('sun')); set(st.hemi, 'intensity', 'hemi', f('amb')); set(st.lampA, 'intensity', 'lampA', f('lamps')); set(st.lampB, 'intensity', 'lampB', f('lamps')); set(st.theme, 'exposure', 'exposure', f('exposure'));
    this.sparks.show(r.drifts, t); const d = r.drifts.filter((x) => t >= x.at && t < x.to && !isOwn(x.kind)).pop(), kind = d && DRIFTS[d.kind]?.d; if (d && kind) st.flakes.set(d.k <= 0 ? null : { ...kind, vel: kind.vel.map((v) => v * d.speed) as Drift['vel'], color: d.color ?? kind.color, n: Math.min(1, kind.n * d.k), k: Math.min(1, kind.k * Math.min(1, 0.4 + d.k * 0.6)) }); else if (r.drifts.length && last && !this.told && !on) this.plain(...last);
  }
  /** Eigenes Licht der Einstellung: nur der Unterschied zu dem des Schauplatzes, und vor dem nächsten Bild wieder zurück */
  private shine(r: Reel, t: number) { const by = airShift(r.air, t); if (!by) return; this.air = readAir(this.st); writeAir(this.st, this.air.map((x, i) => x + by[i]!)); }
  /** Nächstes Bild stellt alle frisch hin, auch die Figuren des Schauplatzes */ rewind() { this.t = NaN; this.sparks.rewind(); this.anew = true; } private anew = false; private calmed = new Set<RiggedFigure>();
  /** Ab hier wird abgespielt: Kleine Gesten sind wieder erlaubt */ loosen() { for (const f of this.calmed) loosen(f); this.calmed.clear(); }
  dispose() { this.before(); if (this.hooked) this.motion.hook((this.hooked = false), this.tag); for (const [p, x] of this.paced) p.cast({ pace: x.own }); this.paced.clear(); this.gone = true; this.sparks.dispose(); for (const id of [...this.live.keys()]) this.drop(id); for (const l of this.leads.values()) l.free(); this.leads.clear(); this.lent.length = 0; }
}
type Pace = ((t: number) => number) | undefined;
/** Mischt die Haltung vor einem Wechsel noch hinein */
function blendIn(L: Local, m: NonNullable<Live['mix']>) { const x = Math.max(0, m.left / m.all), k = x * x * (3 - 2 * x); if (k <= 0) return; L.read(); L.q.forEach((a, i) => { if (m.q[i]) { a.slerp(m.q[i]!, k); L.p[i]!.lerp(m.p[i]!, k); L.hot[i] = 1; } }); L.write(); }
const sigOf = (r: RoleDoc) => JSON.stringify([r.kind, r.ref, r.variant ?? 0, r.theme ?? '']);
const themeOf = (id: string | undefined): Theme => (id && Object.hasOwn(THEMES, id) ? THEMES[id as keyof typeof THEMES] : THEMES.woods);
function lookOf(id: string): FigureLook { const c = Classes.find(id); if (c) return { ...LOOK, weapon: c.weapons[0]!.type, armorTier: 2, weaponTier: 2, tint: c.color } as FigureLook; return Companions.find(id)?.look ?? LOOK; }
/** letzter Block, der `t` deckt */
export function activeAct(d: RoleDoc, t: number, fits: (a: RoleDoc['acts'][number]) => boolean): number { let at = -1; d.acts.forEach((a, i) => { if (fits(a) && t >= a.at && t < a.at + a.dur && (at < 0 || a.at >= d.acts[at]!.at)) at = i; }); return at; }
const buf: number[] = [];
function value(d: RoleDoc, prop: string, t: number, rest: number[]): number[] { const k = d.tracks.find((x) => x.prop === prop); return k && !k.mute && k.keys.length ? valuesAt(k.keys, t, k.keys[0]!.v.length, prop === 'pos' ? [] : buf).slice() : rest; }

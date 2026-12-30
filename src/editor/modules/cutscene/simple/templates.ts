/**
 * Vorlagen für neue Filme. Aus Ort und Figuren entsteht ein ganzer Film: Einstellungen mit Kamera, Wege, Gesten, Beispielsätze, Musik und Umgebung.
 * Reine Rechnung ohne Oberfläche und Spiel. Zu jeder Einstellung liegt ihre einfache Beschreibung (`ShotPlan`) bei.
 */
import { markOf } from './plan';
import { isCat } from '../../../../pack/shape/clips';
import { type CutDoc, type Reel, type RoleDoc, type VoiceDoc, emptyReel, readTime } from '../../../../pack/shape/cutscenes';
import type { Key } from '../../../../pack/shape/keys';
import { round } from '../model';
import type { ShotPlan } from './contract';
import { GAP, LEAD } from './lines';
import { type Place, floorAt, sceneCut, spot } from './places';
import { type Actor, type Pose2, shoot } from './shoot';
import { type Body, bodyOf } from './sizes';

export interface Person { ref: string; name: string; /** tritt als Boss auf */ boss?: boolean }
export type Tone = 'neutral' | 'think' | 'happy' | 'laugh' | 'sad' | 'surprised' | 'angry' | 'hurt' | 'threat' | 'triumph';
/** Was die Vorlage vom Spiel wissen muss */
export interface Sounds { /** kurzer Laut einer Person, falls sie eine Stimme hat */ utter(ref: string, tone: Tone): Omit<VoiceDoc, 'at' | 'line'> | null; music(id: string): boolean; cue(id: string): boolean; bed(id: string): boolean }
export type TemplateId = 'talk' | 'boss' | 'arrive' | 'travel' | 'farewell' | 'empty';
export interface Template { id: TemplateId; name: string; about: string; icon: string; /** Vorgabe */ cast: string[]; place: string; /** Name des Films */ title(p: readonly Person[]): string }
export const MOST = 4;
const and = (l: readonly string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l[0] ?? '');
export const TEMPLATES: readonly Template[] = [
  { id: 'talk', name: 'Gespräch', about: 'Sie stehen beisammen und reden.', icon: 'tag', cast: ['npc_veyra', 'npc_brannoc'], place: 'court', title: (p) => `Gespräch: ${and(p.map((x) => x.name))}` },
  { id: 'boss', name: 'Auftritt eines Bosses', about: 'Ein Boss kommt und stellt sich den Helden.', icon: 'enemy', cast: ['hero', 'mate', 'fallen_guardian'], place: 'gate', title: (p) => `Auftritt: ${(p.find((x) => x.boss) ?? p.at(-1))?.name ?? ''}` },
  { id: 'arrive', name: 'Ankunft', about: 'Jemand kommt an und wird begrüßt.', icon: 'spawn', cast: ['npc_talla', 'hero', 'mate'], place: 'b_citadel', title: (p) => `Ankunft: ${and(p.slice(p.length > 1 ? 1 : 0).map((x) => x.name))}` },
  { id: 'travel', name: 'Reise', about: 'Sie sind zu Fuß unterwegs.', icon: 'world', cast: ['hero', 'mate'], place: 'road', title: () => 'Unterwegs' },
  { id: 'farewell', name: 'Abschied', about: 'Einer geht, die anderen bleiben.', icon: 'redo', cast: ['npc_corvin', 'npc_maera'], place: 'garden', title: (p) => `Abschied: ${p[0]?.name ?? ''}` },
  { id: 'empty', name: 'Leer', about: 'Nur Ort und Figuren, den Rest machst du.', icon: 'film', cast: ['hero', 'mate'], place: 'stage_meadow', title: () => 'Neuer Film' },
];

/** Weg und Blick einer Figur mit wenigen Schlüsseln: einer je Halt, Aufbruch und Wendung. In Maßen des Orts und Sekunden ab Filmanfang */
class Walk {
  readonly pos: { t: number; x: number; z: number; e?: Key['e'] }[] = []; readonly rot: { t: number; yaw: number; e?: Key['e'] }[] = []; readonly speed: number;
  constructor(readonly body: Body, x: number, z: number, yaw: number) { this.speed = Math.min(1.35, Math.max(0.8, body.h * 0.68)); this.pos.push({ t: 0, x, z }); this.rot.push({ t: 0, yaw }); }
  private get p() { return this.pos.at(-1)!; } private get y() { return this.rot.at(-1)!.yaw; } private near(yaw: number) { return this.y + ((((yaw - this.y + 180) % 360) + 360) % 360) - 180; }
  /** dreht sich ab `t` */ turn(t: number, yaw: number) { const to = this.near(yaw), d = Math.abs(to - this.y); if (d < 1) return this; if (t > this.rot.at(-1)!.t + 0.01) this.rot.push({ t: round(t), yaw: this.y }); this.rot.push({ t: round(t + Math.max(0.35, d / 200)), yaw: to }); return this; }
  /** geht ab `t` zu einer Stelle und liefert, wann er da ist. `steady`: läuft gleichmäßig weiter, ohne anzuhalten; `by`: spätestens dann ist er da */
  go(t: number, x: number, z: number, o: { steady?: boolean; by?: number } = {}): number { const a = this.p, d = Math.hypot(x - a.x, z - a.z); if (d < 0.05) return t; if (t > a.t + 0.01) this.pos.push({ t: round(t), x: a.x, z: a.z }); if (o.steady) this.p.e = 'linear'; const end = o.by ?? t + d / (this.speed * (o.steady ? 1 : 0.8)); this.turn(Math.max(0, t - 0.15), Math.atan2(x - a.x, z - a.z) / RAD); this.pos.push({ t: round(end), x, z }); return end; }
  /** steht ab `t` woanders: Sprung zwischen zwei Einstellungen */ jump(t: number, x: number, z: number, yaw: number) { const a = this.p, b = this.rot.at(-1)!; this.pos.push({ t: round(t - 0.002), x: a.x, z: a.z, e: 'step' }, { t: round(t), x, z }); if (b.t < t - 0.002) this.rot.push({ t: round(t - 0.002), yaw: b.yaw, e: 'step' }); else b.e = 'step'; this.rot.push({ t: round(t), yaw }); return this; }
  at(t: number): Pose2 { const f = (l: { t: number; e?: Key['e'] }[], v: (x: never) => number) => { let i = 0; l.forEach((k, n) => { if (k.t <= t) i = n; }); const a = l[i]!, b = l[i + 1]; if (!b || t <= a.t || a.e === 'step') return v(a as never); const u = Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t)), k = a.e === 'linear' ? u : u * u * (3 - 2 * u); return v(a as never) + (v(b as never) - v(a as never)) * k; }; return { x: f(this.pos, (k: { x: number }) => k.x), z: f(this.pos, (k: { z: number }) => k.z), yaw: f(this.rot, (k: { yaw: number }) => k.yaw) }; }
}
const RAD = Math.PI / 180, STEP = 0.25;

/** Ein Satz: wer, was und in welcher Stimmung */ type Say = [who: Star | null, text: string, tone?: Tone];
interface Star { p: Person; id: string; body: Body; cat: boolean; walk: Walk; acts: RoleDoc['acts']; /** erst ab dann ist er da (s) */ from: number }
interface Made { reel: Reel; plans: Record<string, ShotPlan> }
export interface Order { template: TemplateId; place: Place; cast: readonly Person[]; id: () => string; sounds: Sounds }

/** Baut den Film Einstellung für Einstellung auf */
class Set {
  readonly r = emptyReel(); readonly plans: Record<string, ShotPlan> = {}; t = 0; private shots: { cut: CutDoc; plan: ShotPlan; from: number; who: Star[] }[] = [];
  constructor(readonly o: Order) {}
  star(p: Person, x: number, z: number, yaw: number): Star { const body = bodyOf(p.ref), wide = this.o.place.wide; return { p, id: this.o.id(), body, cat: isCat(p.ref), acts: [], from: 0, walk: new Walk(body, Math.min(wide, Math.max(-wide, x)), z, yaw) }; }
  /** Neue Einstellung; mit Sätzen dauert sie so lange, wie man sie liest */
  shot(who: Star | null, plan: Omit<ShotPlan, 'who'>, dur: number, says: Say[] = [], o: { cross?: number; lead?: number; see?: Star[] } = {}): { from: number; to: number; said: number[] } {
    const { r } = this, from = this.t, said: number[] = []; let t = from + (o.lead ?? LEAD);
    for (const [s, text, tone] of says) { const id = this.o.id(), d = readTime(text), hero = !s || s.p.ref === 'hero' || s.p.ref === 'mate'; r.captions.push({ from: round(t), to: round(t + d), text, id, ...(s ? { role: s.id, ...(hero ? {} : { who: s.p.name }) } : {}) }); const v = s && this.o.sounds.utter(s.p.ref, tone ?? 'neutral'); if (v) r.voice.push({ ...v, at: round(t + 0.06), line: id }); if (s && !s.cat && s.body.talks && d > 1) s.acts.push({ at: round(t), dur: round(d), move: 'stir:talk' }); said.push(t); t += d + GAP; }
    const len = round(Math.max(dur, says.length ? t - from + 0.25 : 0)), cut = sceneCut(this.o.place, this.o.id(), this.shots.length + 1, len); if (o.cross) cut.cross = o.cross; const whole: ShotPlan = { who: who?.id ?? '', ...plan }; this.shots.push({ cut, plan: whole, from, who: o.see ?? [] }); this.plans[cut.id] = whole; this.t = round(from + len); return { from, to: this.t, said };
  }
  act(s: Star, t: number, move: string, dur: number) { if (s.cat || (s.body.quad && move.startsWith('do:'))) return; s.acts = s.acts.filter((a) => a.at + a.dur <= t || a.at >= t + dur || a.move !== 'stir:talk'); s.acts.push({ at: round(t), dur, move }); }
  cue(at: number, snd: string, gain: number, rate?: number) { if (this.o.sounds.cue(snd)) this.r.cues.push({ at: round(at), snd, gain, ...(rate ? { rate } : {}) }); }
  jolt(t: number, k: number, dur: number) { const s = this.shots.find((x) => t >= x.from && t < x.from + x.cut.dur); if (s) (s.cut.jolts ??= []).push({ t: round(t - s.from), k, dur }); }
  /** Schritte zu einem Weg */ steps(s: Star, from: number, to: number, snd = this.o.place.step, gain = 0.3) { if (s.cat) return; const every = s.body.h > 2.25 ? 0.68 : 0.5; for (let t = from + 0.2, i = 0; t < to - 0.1; t += every, i++) this.cue(t, snd, gain * (i % 2 ? 0.85 : 1), 1 + ((i * 7) % 5) * 0.014); }

  finish(stars: readonly Star[], music: string | null): Made {
    const { r, o } = this, { place } = o, end = this.t, last = this.shots.at(-1)!; r.cuts = this.shots.map((s) => s.cut);
    for (const s of this.shots) { const see = s.who.length ? s.who : stars; r.cams[s.cut.id] = shoot(place, s.plan, s.cut.dur, see.map((x): Actor => ({ id: x.id, body: x.body, at: (t) => x.walk.at(s.from + t) }))); /* So zeigt die Karte „Kamera“, was gewählt ist, und zieht später nach */ s.cut.plan = { ...s.plan, mark: markOf(r.cams[s.cut.id]) }; }
    r.roles = stars.map((s): RoleDoc => ({ id: s.id, kind: 'figure', ref: s.p.ref, name: s.p.name, at: s.from, to: end, acts: s.acts.sort((a, b) => a.at - b.at), tracks: [{ bone: '', prop: 'pos', keys: ground(place, s.walk) }, { bone: '', prop: 'rot', keys: s.walk.rot.map((k) => ({ t: k.t, v: [0, Math.round((k.yaw + place.turn) * 10) / 10, 0], ...(k.e ? { e: k.e } : {}) })) }] }));
    r.dur = end; r.hold = round(end - 0.6); r.handover = round(end - 0.2); r.veils.black = [[0, 1], [0.9, 0], [round(end - 0.9), 0], [end, 1]]; if (last.cut.dur < 1.2) r.veils.black[2]![0] = round(end - 0.5);
    if (o.sounds.bed(place.bed)) r.beds.push({ at: 0, to: end, snd: place.bed, gain: 0.3, fade: 0.8 }); if (music && o.sounds.music(music)) r.score.push({ at: 0, to: end, track: music, gain: 0.7, fade: 1, out: 1.4 }); r.cues.sort((a, b) => a.at - b.at); return { reel: r, plans: this.plans };
  }
}
/** Weg auf dem Boden: Wo er uneben ist, liegen Schlüssel dicht genug, dass niemand schwebt oder einsinkt */
function ground(place: Place, w: Walk): Key[] {
  const out: Key[] = [], key = (t: number, x: number, z: number, e?: Key['e']) => out.push({ t, v: [...spot(place, x, z)], ...(e ? { e } : {}) });
  w.pos.forEach((k, i) => { const n = w.pos[i + 1]; if (!n || k.e === 'step' || !place.floor || Math.hypot(n.x - k.x, n.z - k.z) < 0.05) { key(k.t, k.x, k.z, k.e); return; } const m = Math.max(1, Math.ceil(Math.hypot(n.x - k.x, n.z - k.z) / STEP)); for (let j = 0; j < m; j++) { const t = round(k.t + ((n.t - k.t) * j) / m), p = w.at(t); key(t, p.x, p.z, 'linear'); } });
  return out;
}

/** Abstand, in dem zwei nebeneinander stehen und reden */ const apart = (a: Body, b: Body) => Math.max(0.95, a.r + b.r + 0.45);
/** Stellt alle im offenen Halbkreis auf: Jeder ist zu sehen, und sie schauen einander an */
function circle(set: Set, cast: readonly Person[]): Star[] {
  const b = cast.map((p) => bodyOf(p.ref)); if (cast.length === 1) return [set.star(cast[0]!, 0, 0, 12)]; if (cast.length === 2) { const d = apart(b[0]!, b[1]!) / 2; return [set.star(cast[0]!, -d, 0, 50), set.star(cast[1]!, d, 0, -50)]; }
  if (cast.length === 3) { const d = Math.max(apart(b[0]!, b[1]!), apart(b[1]!, b[2]!)) * 0.92; return [set.star(cast[0]!, -d, 0, 62), set.star(cast[1]!, 0, -0.75, 0), set.star(cast[2]!, d, 0, -62)]; }
  const d = Math.max(apart(b[1]!, b[2]!), 1.05) / 2, e = d + Math.max(apart(b[0]!, b[1]!), apart(b[2]!, b[3]!)) * 0.85; return [set.star(cast[0]!, -e, 0.1, 66), set.star(cast[1]!, -d, -0.65, 18), set.star(cast[2]!, d, -0.65, -18), set.star(cast[3]!, e, 0.1, -66)];
}
/** Kater reden nicht: Aus jedem Satz wird bei ihnen ein Miau */ const says = (s: Star, text: string, tone?: Tone): Say => (s.cat ? [s, tone === 'surprised' ? 'Mrrau?' : 'Miau.'] : [s, text, tone]);
const meow = (set: Set, s: Star, t: number) => { if (s.cat) set.cue(t, /gizmo/i.test(s.p.ref) ? 'cat_meow_gizmo' : 'cat_meow_kuschel', 0.7); };
/** Von welcher Seite man ein Gesicht am besten sieht: immer von der offenen Seite des Orts */ const open = (s: Star, t: number) => { const y = s.walk.at(t).yaw; return y > 25 ? 'frontRight' as const : y < -25 ? 'frontLeft' as const : 'front' as const; };

export function compose(o: Order): Made {
  const set = new Set(o), { place } = o, cast = o.cast.slice(0, MOST), w = place.wide; const speak = (s: Star, framing: 'half' | 'near' | 'face', drive: ShotPlan['drive'], text: string, tone?: Tone, dur = 2.4) => { const x = set.shot(s, { framing, side: open(s, set.t), drive, amount: 0.5 }, dur, [says(s, text, tone)]); meow(set, s, x.said[0]!); return x; };
  if (!cast.length) { set.shot(null, { framing: 'wide', side: 'front', drive: 'in', amount: 0.6 }, 6); return set.finish([], null); }
  switch (o.template) {
    case 'empty': { const s = circle(set, cast); set.shot(null, { framing: 'full', side: 'front', drive: 'in', amount: 0.5 }, 6); return set.finish(s, null); }

    case 'talk': {
      const s = circle(set, cast), [a, b, c, d] = s as [Star, Star?, Star?, Star?]; set.shot(null, { framing: 'wide', side: 'front', drive: 'in', amount: 0.8 }, 3.2);
      if (!b) { speak(a, 'half', 'in', 'Hundert Jahre ohne Sonne.', 'sad'); speak(a, 'face', 'in', 'Und trotzdem sind wir noch da.', 'think'); set.shot(null, { framing: 'full', side: 'frontLeft', drive: 'out', amount: 0.8 }, 3.4); return set.finish(s, place.music); }
      const cats = a.cat || b.cat, first = speak(a, 'half', 'in', cats ? 'Na, du? Hast du Hunger?' : 'Da bist du ja. Ich habe auf dich gewartet.', 'happy'); set.act(a, first.said[0]!, a.body.talks ? 'stir:talk' : 'do:greet', a.body.talks ? 2.6 : 2); const tired = speak(b, 'half', 'still', a.cat ? 'Ich habe dir etwas Fisch aufgehoben.' : 'Der Weg war weit. Überall Verlorene.', 'think'); if (!b.body.talks) set.act(b, tired.said[0]!, 'do:relief', 2); if (c) c.walk.turn(first.to, 40);
      if (c) { speak(c, 'near', 'in', 'Hier sind wir erst einmal sicher.', 'neutral'); } speak(a, 'near', 'in', cats ? 'Komm her, hier ist es warm.' : 'Ruh dich aus. Morgen gehen wir weiter.', 'neutral'); if (d) speak(d, 'near', 'still', 'Ich übernehme die erste Wache.', 'neutral'); { const yes = speak(b, 'near', 'in', 'Dann gehen wir zusammen.', 'happy'); if (!b.body.talks) set.act(b, yes.said[0]!, 'do:thank', 1.8); if (c) c.walk.turn(yes.from - 0.2, -40); }
      set.shot(null, { framing: 'wide', side: 'front', drive: 'out', amount: 0.9 }, 3.4); return set.finish(s, place.music);
    }

    case 'boss': {
      const boss = cast.find((p) => p.boss) ?? cast.at(-1)!, party = cast.filter((p) => p !== boss), big = bodyOf(boss.ref), solo = !party.length, edge = Math.max(1.4, w); let x = -edge + 0.35;
      const heroes = party.map((p, i) => { const b = bodyOf(p.ref), s = set.star(p, i === 2 ? -edge + 0.2 : x, [0.1, -0.7, 0.75][i]!, 70); x += b.r * 0.6 + 0.5; return s; }), front = Math.max(-edge, ...heroes.map((h) => h.walk.at(0).x + h.body.r)), goal = solo ? 0 : Math.min(edge, Math.max(front + 1.5 + big.r, 0.5)), b = set.star(boss, edge, -Math.min(place.deep, 1.6), -40), track = `boss_${boss.ref}`, all = [...heroes, b], calm = b.cat;
      if (!solo) { const h = heroes[0]!, one = set.shot(null, { framing: 'full', side: 'frontLeft', drive: 'in', amount: 0.7 }, 3.4, [says(h, calm ? 'Pst. Da kommt jemand.' : heroes.length > 1 ? 'Hört ihr das?' : 'Was war das?', 'surprised')], { see: heroes, lead: 1.1 }); if (!calm) { set.cue(one.from + 0.5, 'wx_thunder_far', 0.6); set.jolt(one.from + 0.7, 0.03, 0.7); } }
      const come = set.t; /* Vorher ist er nirgends zu sehen */ b.from = come; const far = Math.hypot(edge - goal, Math.min(place.deep, 1.6)), slow = 0.95, need = Math.max(2.6, far / slow + 0.7); b.walk.go(come + 0.2, goal, 0, { by: come + 0.2 + Math.max(0.6, far / slow) }); const enter = set.shot(b, { framing: 'full', side: 'front', drive: 'in', amount: 0.7 }, need, [[null, boss.name]], { lead: 0.9 }); b.walk.turn(enter.to - 0.5, solo ? 0 : -62); if (!calm) { set.steps(b, enter.from, enter.from + 0.2 + far / slow, 'heavy_step', 0.6); for (let t = enter.from + 0.45; t < enter.from + far / slow; t += 0.68) set.jolt(t, 0.016, 0.3); }
      const roar = set.t, r1 = set.shot(b, { framing: 'half', side: solo ? 'front' : 'frontLeft', drive: 'in', amount: 0.7 }, 3.2, [says(b, 'Wer wagt sich hierher?', 'threat')], { lead: calm ? 0.5 : 1.5 }); meow(set, b, r1.said[0]!); if (!calm) { set.act(b, roar + 0.15, 'clip:roar', 1.5); set.cue(roar + 0.35, o.sounds.cue(`boss_${boss.ref}_roar`) ? `boss_${boss.ref}_roar` : 'boss_fallen_guardian_roar', 0.9); set.jolt(roar + 0.5, 0.07, 1.1); }
      if (!solo) { const h = heroes[0]!, t = set.t; if (!calm) for (const x2 of heroes) set.act(x2, t + 0.05, 'do:startle', 1.1); const l = set.shot(h, { framing: 'half', side: 'frontRight', drive: 'in', amount: 0.6 }, 2.8, [says(h, calm ? `Es ist nur ${boss.name}.` : heroes.length > 1 ? 'Wir. Und wir gehen nicht wieder.' : 'Ich. Und ich gehe nicht wieder.', calm ? 'laugh' : 'angry')], { lead: 0.9 }); meow(set, h, l.said[0]!); }
      set.shot(null, { framing: 'full', side: 'front', drive: 'in', amount: 0.9 }, 3.2); return set.finish(all, calm ? place.music : o.sounds.music(track) ? track : 'boss_fallen_guardian');
    }

    case 'arrive': {
      const host = cast.length > 1 ? cast[0]! : null, guests = host ? cast.slice(1) : cast, h = host && set.star(host, Math.min(w, 1.25), -0.1, -62), left = h ? h.walk.at(0).x : 0.9; let stop = left - (h ? apart(h.body, bodyOf(guests[0]!.ref)) + 0.15 : 0.6);
      const come = guests.map((p, i) => { const b = bodyOf(p.ref), at = stop, z = [0, -0.65, 0.55][i]!; stop -= b.r * 0.7 + 0.55; return { at, z, s: set.star(p, -w - i * 0.25, z, 90) }; }); for (const c of come) c.s.walk.pos[0]!.x = -w - (come.indexOf(c) ? 0.5 : 0); const g = come[0]!.s, stars = [...(h ? [h] : []), ...come.map((c) => c.s)], there = come.map((c) => { const t = c.s.walk.go(0, c.at, c.z); set.steps(c.s, 0, t); c.s.walk.turn(t - 0.1, h ? 62 : 15); return t; }), when = Math.max(...there);
      const wide = Math.max(3, Math.min(when * 0.62, 4.6)); set.shot(null, { framing: 'wide', side: 'front', drive: 'in', amount: 0.5 }, wide); if (h) { set.act(h, set.t + 0.3, 'do:greet', 2); const l = speak(h, 'half', 'in', 'Da kommt jemand!', 'surprised', Math.max(2.4, when - wide)); void l; } else if (when > set.t) set.shot(g, { framing: 'full', side: 'front', drive: 'follow', amount: 0.5 }, round(when - set.t + 0.4));
      if (h) { { const ask = speak(g, 'half', 'still', 'Ist hier noch Platz für uns?', 'neutral'); if (!g.body.talks) set.act(g, ask.from + 0.2, 'do:greet', 2); } speak(h, 'near', 'in', 'Für euch immer. Kommt ans Licht.', 'happy'); if (come[1]) speak(come[1].s, 'near', 'still', 'Endlich. Es war so dunkel da draußen.', 'think'); } else { speak(g, 'half', 'in', 'Endlich. Hier muss es sein.', 'think'); if (come[1]) speak(come[1].s, 'near', 'still', 'Es sieht verlassen aus.', 'think'); }
      set.shot(null, { framing: 'wide', side: 'front', drive: 'out', amount: 0.9 }, 3.2); return set.finish(stars, place.music);
    }

    case 'travel': {
      const gap = (i: number) => i * 1.15, n = cast.length, stars = cast.map((p, i) => set.star(p, -w - gap(i) * 0.5, [0, -0.6, 0.3, -0.9][i]!, 90)), [a, b] = stars as [Star, Star?], pace = Math.min(...stars.map((s) => s.walk.speed)), /* Kater springen nicht von Ort zu Ort: Mit ihnen geht es in einem Stück */ roomy = w >= 2.9 && !stars.some((s) => s.cat), line: Say[] = [[null, 'Sie gingen, bis keiner mehr die Tage zählte.']]; stars.forEach((s, i) => { s.walk.pos[0]!.x = -w - gap(i) + (roomy ? 1.2 : 0.6); });
      const leg = (from: number, dur: number) => { for (const s of stars) { const p = s.walk.at(from); s.walk.go(from, p.x + pace * dur, p.z, { steady: true, by: from + dur }); set.steps(s, from, from + dur, place.step, 0.24); } }, back = (t: number, x: number) => stars.forEach((s, i) => s.walk.jump(t, x - gap(i), s.walk.at(t).z, 90));
      if (roomy) { /* Jede Einstellung zeigt ein neues Stück Weg */
        const d1 = Math.max(3.4, readTime(line[0]![1]) + 1.1); leg(0, d1); set.shot(null, { framing: 'wide', side: 'front', drive: 'right', amount: 0.4 }, d1, line, { lead: 0.8 });
        const talk = (s: Star, side: 'front' | 'frontLeft' | 'frontRight', text: string, tone: Tone, x: number) => { const l = says(s, text, tone), d = Math.max(2.4, LEAD + readTime(l[1]) + 0.6), t = set.t; back(t, x); leg(t, d); const q = set.shot(s, { framing: 'half', side, drive: 'follow', amount: 0.5 }, d, [l], { cross: 0.5 }); meow(set, s, q.said[0]!); };
        talk(a, 'frontLeft', b ? 'Wie weit ist es noch?' : 'Noch ein Stück. Dann raste ich.', 'think', -w + 0.6 + gap(0)); if (b) talk(b, 'frontLeft', 'Bis zum nächsten Feuer.', 'neutral', -w + 0.6 + gap(1)); const t = set.t; back(t, Math.max(-w + gap(n - 1), -1.6)); leg(t, 3.8); set.shot(null, { framing: 'wide', side: 'front', drive: 'rise', amount: 0.9 }, 3.8, [], { cross: 0.6 });
      } else { /* Wenig Platz: hinein, kurz innehalten, weiter */
        const mid = (i: number) => 0.45 - gap(i) * 0.75; let at = 0; stars.forEach((s, i) => { const t = s.walk.go(0, mid(i), s.walk.at(0).z); set.steps(s, 0, t); s.walk.turn(t, i % 2 ? 40 : 65); at = Math.max(at, t); }); set.shot(null, { framing: 'wide', side: 'front', drive: 'in', amount: 0.5 }, Math.max(3.6, at + 0.2), line, { lead: 0.8 }); speak(a, 'half', 'in', b ? 'Wie weit ist es noch?' : 'Noch ein Stück. Dann raste ich.', 'think'); if (b) speak(b, 'half', 'still', 'Bis zum nächsten Feuer.', 'neutral');
        const t = set.t; stars.forEach((s, i) => { const e = s.walk.go(t + 0.2 + i * 0.25, w - gap(i) * 0.75, s.walk.at(t).z); set.steps(s, t + 0.3, e); }); set.shot(null, { framing: 'wide', side: 'front', drive: 'still', amount: 0 }, 3.4);
      } return set.finish(stars, place.music);
    }

    case 'farewell': {
      const s = circle(set, cast), a = s[0]!, rest = s.slice(1), b = rest[0]; set.shot(null, { framing: 'full', side: 'front', drive: 'in', amount: 0.6 }, 3); const go = (t: number) => { const e = a.walk.go(t, -w, Math.min(0.5, place.deep * 0.2)); set.steps(a, t, Math.min(e, t + 5)); return e; };
      if (!b) { speak(a, 'half', 'in', 'Hier trennen sich unsere Wege.', 'sad'); speak(a, 'face', 'in', 'Lebt wohl.', 'sad'); const t = set.t; go(t + 0.5); set.shot(null, { framing: 'wide', side: 'front', drive: 'out', amount: 0.7 }, 4.4); return set.finish(s, 'title'); }
      speak(a, 'half', 'in', 'Hier trennen sich unsere Wege.', 'sad'); speak(b, 'near', 'in', 'Pass auf dich auf.', 'sad'); if (rest[1]) speak(rest[1], 'near', 'still', 'Und komm zurück.', 'sad'); speak(a, 'near', 'still', 'Wenn die Sonne wieder scheint.', 'happy');
      const t = set.t, end = go(t + 0.4); for (const x of rest) set.act(x, t + 1.2 + rest.indexOf(x) * 0.3, 'do:greet', 2.2); set.shot(null, { framing: 'wide', side: 'front', drive: 'still', amount: 0 }, Math.min(5, Math.max(3.6, end - t + 0.3))); for (const x of rest) x.walk.turn(t + 0.9, -72); set.shot(b, { framing: 'near', side: 'frontLeft', drive: 'in', amount: 0.8 }, 3.4); return set.finish(s, 'title');
    }
  }
}
/** Höhe des Bodens unter jeder Figur, für Prüfungen */ export const footing = (p: Place, x: number, z: number) => p.at[1] + floorAt(p, x, z);

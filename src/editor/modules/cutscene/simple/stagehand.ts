/** Gemeinsamer Helfer der Karten „Kamera“ und „Figuren“: misst, rechnet und schreibt. Je Editor gibt es einen. */
import type { P3, Reel, RoleDoc } from '../../../../pack/shape/cutscenes';
import type { Editor } from '../editor';
import type { Seen } from '../game';
import * as M from '../model';
import type { ShotPlan } from './contract';
import * as D from './deeds';
import { type Result, type Take, aim, planOf, standing, viewFrom, whoOf } from './plan';

export class Stagehand {
  private users = 0; private off: (() => void)[] = []; private timer = 0; /** Hat die Kamera ihren Wunschplatz bekommen? je Einstellung */ readonly got = new Map<string, Result>(); /** gerade gewählt, aber noch nicht gerechnet */ private want: { cut: string; plan: ShotPlan } | null = null; private line: Promise<unknown> = Promise.resolve(); private show: { t: number; range: [number, number] | null; loop: boolean; sound: boolean; begun: boolean } | null = null;
  constructor(readonly ed: Editor) {}
  /** Solange eine Karte offen ist, lässt sich im Bild anfassen. */
  open(): () => void {
    if (!this.users++) { this.off = [this.ed.bus.on('change', () => this.ready()), this.ed.bus.on('time', () => { this.watch(); this.ready(); })]; this.ready(); } let on = true;
    return () => { if (!on) return; on = false; if (--this.users) return; for (const f of this.off.splice(0)) f(); clearTimeout(this.timer); const p = this.ed.part; if (p) { p.simple = false; p.aim(null); p.rehearse(null); } };
  }
  /** Misst die Einstellung, sobald Ruhe ist: Dann antwortet jede Wahl sofort. */
  private ready() { const p = this.ed.part; if (!p) return; p.simple = this.users > 0; clearTimeout(this.timer); if (!p.id || p.playing) return; this.timer = window.setTimeout(() => { const c = this.ed.cut; if (c && this.ed.part === p && p.id && !p.playing && !p.busy && !p.take(c.id)) void p.measure(c.id).then(() => this.ed.bus.emit('pick', undefined), () => {}); }, 350); }
  get i(): number { const { ed } = this, r = ed.reel; return r ? M.cutIndex(r, Math.min(ed.t, r.dur - 1e-3)) : 0; }
  whom = (who: string, name = ''): D.Whom => ({ who, name: name || this.seen().find((x) => x.who === who)?.name || 'Figur', newId: this.ed.newId });
  seen(): Seen[] { return this.ed.part?.seen() ?? []; }
  role(who: string | null): RoleDoc | undefined { const r = this.ed.reel; if (!r || !who) return; const [a, b] = D.spanOf(r, this.i); return r.roles.find((x) => whoOf(x) === who && x.at < b - 0.02 && x.to > a + 0.02); }

  // ---- Kamera
  /** Geltende einfache Kamera; null = von Hand gesetzt */
  plan(): ShotPlan | null { const c = this.ed.cut, r = this.ed.reel; if (!c || !r) return null; return this.want?.cut === c.id ? this.want.plan : planOf(r, c); }
  /** Rechnet und übernimmt eine Kamera. `phase` live: nur zeigen, während am Regler gezogen wird */
  async shoot(plan: ShotPlan, label: string, phase: 'live' | 'end' = 'end'): Promise<void> {
    const { ed } = this, p = ed.need(), c = ed.cut, { id } = ed; if (!c) throw new Error('Öffne zuerst einen Film.'); if (p.free) p.free = false; const cut = c.id; this.want = { cut, plan };
    const job = async () => {
      const take = p.take(cut) ?? (await p.measure(cut)); if (ed.id !== id || (this.want && this.want.plan !== plan && this.want.cut === cut)) return; const fn = (r: Reel) => { const i = r.cuts.findIndex((x) => x.id === cut); if (i < 0) return; const got = aim(r, i, plan, take); if (!got) throw new Error('In diesem Bild ist noch niemand zu sehen. Füge zuerst eine Figur hinzu.'); this.got.set(cut, got); };
      try { if (phase === 'live') ed.live(fn); else { this.want = null; ed.edit(`Kamera ${label}`, fn); } } finally { if (this.want?.plan === plan) this.want = null; ed.bus.emit('pick', undefined); }
    }; const run = this.line.then(job, job); this.line = run.catch(() => {}); ed.bus.emit('pick', undefined); await run;
  }
  /** Spielt diese Einstellung einmal vor und kehrt zur alten Stelle zurück */
  preview() { const p = this.ed.need(), r = this.ed.now(), [a, b] = D.spanOf(r, this.i); this.stopPreview(); this.show = { t: p.t, range: p.range, loop: p.loop, sound: p.sound, begun: false }; p.range = [a, b]; p.loop = false; p.sound = false; p.seek(a); p.play(true); this.show.begun = true; }
  get previewing() { return !!this.show; }
  private watch() { const p = this.ed.part; if (this.show?.begun && p && !p.playing) this.stopPreview(); }
  stopPreview() { const s = this.show, p = this.ed.part; if (!s || !p) return; this.show = null; if (p.playing) p.play(false); Object.assign(p, { range: s.range, loop: s.loop, sound: s.sound }); if (p.id) p.seek(s.t); }
  /** Übernimmt die jetzige Ansicht: für das ganze Bild, nur den Anfang oder nur das Ende */
  viewHere(which: 'all' | 'start' | 'end') {
    const { ed } = this, p = ed.need(), c = ed.cut; if (!c) throw new Error('Öffne zuerst einen Film.'); this.stopPreview(); const v = p.pose(), space = p.room(), f = p.format, [a, b] = D.spanOf(ed.now(), this.i); this.want = null; this.got.delete(c.id);
    ed.edit(which === 'all' ? 'Kamera von hier' : which === 'start' ? 'Anfang der Kamerafahrt' : 'Ende der Kamerafahrt', (r) => { const x = r.cuts.find((q) => q.id === c.id)!; r.cams[c.id] = viewFrom(r.cams[c.id], which, v, x.dur, f, space); delete x.plan; }); if (which !== 'all') p.seek(which === 'start' ? a : b - 0.02); p.free = false;
  }

  // ---- Figuren
  /** Ändert den Film in einem Schritt. `fresh`: Haltung oder Besetzung ändern sich; dann wird erst gemessen, damit die Kamera gleich im selben Schritt nachzieht. */
  async change(label: string, fn: (r: Reel) => void, fresh = false): Promise<void> {
    const { ed } = this, p = ed.need(), { id } = ed, c = ed.cut; p.rehearse(null); this.stopPreview(); if (fresh && c && planOf(ed.now(), c)) { ed.live(fn); try { await p.measure(c.id); } catch (e) { ed.cancel(); throw e; } if (ed.id !== id) return; } ed.edit(label, fn);
  }
  /** Eigener Stand laut Schauplatz, ohne was der Film dazutut */
  private base(take: Take | null, who: string) { const l = who.includes('|') ? take?.people.find((x) => x.who === who)?.poses : null; return (t: number): { p: P3; yaw: number } => { if (!l?.length) return { p: [0, 0, 0], yaw: 0 }; let q = l[0]!; for (const x of l) if (x.t <= t + 1e-3) q = x; return { p: q.p, yaw: q.yaw }; }; }
  /** „Geht hierhin“ */
  async walk(who: string, to: P3): Promise<D.Went & { through: boolean }> {
    const { ed } = this, p = ed.need(), i = this.i, c = ed.cut!, take = p.take(c.id) ?? (await p.measure(c.id)), r = ed.now(), me = standing(take, r, i).find((x) => x.who === who), t0 = D.departure(r, i, who, ed.t), local = t0 - D.spanOf(r, i)[0]; if (!me) throw new Error('Diese Figur ist in diesem Bild nicht zu sehen.');
    let q = me.poses[0]!; for (const x of me.poses) if (x.t <= local + 1e-3) q = x; const role = this.role(who), pos = role?.tracks.find((k) => k.prop === 'pos'), base = this.base(take, who), from: P3 = pos ? (M.valueOf(pos.keys, t0).map((v, k) => v + base(local).p[k]!) as P3) : q.p, tall = q.body.hi[1] - q.body.lo[1], w = this.whom(who), { way, through } = D.route(take.room, from, to, tall); let went: D.Went | null = null;
    await this.change(`${w.name} geht`, (x) => { went = D.walkTo(x, i, w, t0, way, { base, tall, ground: take.room }); }); p.who = who; return { ...went!, through };
  }
  /** „Schaut zu …“: eine andere Figur, die Kamera oder eine Stelle */
  async look(who: string, at: P3 | 'camera' | { who: string }, name: string): Promise<void> {
    const { ed } = this, p = ed.need(), i = this.i, me = p.spot(who); if (!me) throw new Error('Diese Figur ist gerade nicht zu sehen.'); const to = Array.isArray(at) ? at : at === 'camera' ? p.filmPose()?.p : p.spot((at as { who: string }).who)?.p; if (!to) throw new Error('Dorthin lässt sich gerade nicht schauen.'); if (Math.hypot(to[0] - me.p[0], to[2] - me.p[2]) < 0.05) throw new Error('Beide stehen an derselben Stelle.');
    const part = who.includes('|'), take = part ? await p.measure(ed.cut!.id) : null, w = this.whom(who), yaw = Math.atan2(to[0] - me.p[0], to[2] - me.p[2]); await this.change(`${w.name} schaut ${name}`, (r) => D.lookTo(r, i, w, ed.t, yaw, part ? this.base(take, who)(ed.t - D.spanOf(r, i)[0]).yaw : 0)); p.who = who;
  }
  async perform(who: string, move: string, label: string, dur: number | null) { const w = this.whom(who), i = this.i, { t } = this.ed; await this.change(`${w.name} ${label}`, (r) => D.perform(r, i, w, t, move, dur), true); this.ed.need().who = who; }
  /** Freie Stelle für jemand Neues: wohin die Kamera blickt, neben denen, die schon dort stehen */
  private place(y: number | null): { at: P3; yaw: number } {
    const p = this.ed.need(), v = p.free ? p.pose() : p.filmPose()!, m = p.room(), others = this.seen().map((x) => p.spot(x.who)).filter((x) => !!x), side: P3 = [-(v.l[2] - v.p[2]), 0, v.l[0] - v.p[0]], n = Math.hypot(side[0], side[2]) || 1; let mid = v.l; const far = Math.hypot(v.l[0] - v.p[0], v.l[2] - v.p[2]); if (far < 1.5) { const k = 1.5 / Math.max(0.05, far); mid = [v.p[0] + (v.l[0] - v.p[0]) * k, v.l[1], v.p[2] + (v.l[2] - v.p[2]) * k]; }
    for (const s of [0, 1.1, -1.1, 2.2, -2.2, 3.3, -3.3, 4.4, -4.4]) { const x = mid[0] + (side[0] / n) * s, z = mid[2] + (side[2] / n) * s; if (others.some((o) => Math.hypot(o.p[0] - x, o.p[2] - z) < 0.85)) continue; const h = m ? m.ground(x, others[0]?.p[1] ?? mid[1], z) : 0; return { at: [M.round(x), M.round(y ?? h), M.round(z)], yaw: Math.atan2(v.p[0] - x, v.p[2] - z) }; } return { at: [M.round(mid[0]), M.round(y ?? 0), M.round(mid[2])], yaw: 0 };
  }
  async add(kind: 'figure' | 'prop' | 'lamp', ref: string, name: string): Promise<void> {
    const { ed } = this, p = ed.need(), r = ed.now(), i = this.i, [a, b] = D.spanOf(r, i), id = ed.newId(), v = p.free ? p.pose() : p.filmPose()!, { at, yaw } = this.place(kind === 'lamp' ? v.l[1] + 0.6 : null), names = new Set(this.seen().map((x) => x.name)); let nr = 1, own = name; while (names.has(own)) own = `${name} ${++nr}`;
    /* so groß wie im Spiel */ const size = kind === 'figure' ? ed.ctx.game.need().registry.Enemies.find(ref)?.scale ?? 1 : 1, x: RoleDoc = { id, kind, ref, name: own, at: a, to: b, acts: [], tracks: [{ bone: '', prop: 'pos', keys: [{ t: a, v: at }] }, ...(kind === 'lamp' ? [] : [{ bone: '', prop: 'rot' as const, keys: [{ t: a, v: [0, M.round((yaw * 180) / Math.PI), 0] }] }]), ...(size === 1 ? [] : [{ bone: '', prop: 'scale' as const, keys: [{ t: a, v: [size] }] }])], ...(kind === 'lamp' ? { reach: 9 } : {}) };
    await this.change(`${own} hinzufügen`, (q) => { q.roles.push(structuredClone(x)); }, kind !== 'lamp'); p.who = id;
  }
  /** Rollen anderer Bilder, die in diesem fehlen; jede Figur nur einmal */
  elsewhere(): RoleDoc[] { const r = this.ed.reel; if (!r) return []; const [a, b] = D.spanOf(r, this.i), here = new Set(this.seen().flatMap((x) => { const q = this.role(x.who); return q ? [`${q.ref}/${q.name}`] : []; })), out = new Map<string, RoleDoc>(); for (const x of r.roles) if (x.kind !== 'part' && (x.to <= a + 0.02 || x.at >= b - 0.02) && !here.has(`${x.ref}/${x.name}`)) { const k = `${x.ref}/${x.name}`, had = out.get(k); if (!had || (x.to <= a + 0.02 && x.to > had.to)) out.set(k, x); } return [...out.values()]; }
  async bring(x: RoleDoc) { const id = this.ed.newId(), i = this.i; await this.change(`${x.name} auch hier zeigen`, (r) => { D.bringIn(r, i, r.roles.find((q) => q.id === x.id) ?? x, id); }, x.kind !== 'lamp'); this.ed.need().who = id; }
  async drop(who: string) { const w = this.whom(who), i = this.i; await this.change(who.includes('|') ? `${w.name} wie im Original` : `${w.name} entfernen`, (r) => D.dismiss(r, i, w)); this.ed.need().who = who.includes('|') ? who : null; }
}
const all = new WeakMap<Editor, Stagehand>();
export const stagehand = (ed: Editor): Stagehand => { let s = all.get(ed); if (!s) all.set(ed, (s = new Stagehand(ed))); return s; };

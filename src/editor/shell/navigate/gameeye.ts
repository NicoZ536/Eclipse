import type { Ctx } from '../../core/module';
import type { Past, Point, Pose } from '../../game/view';
import * as flight from '../../core/flight';
import type { AnimPart } from '../../modules/animation/game';
import type { CutPart } from '../../modules/cutscene/game';
import type { Eye } from './eye';

/** Kamera im Bild des Spiels, gleich ob dort die Szene, die Animationsbühne, ein Film oder eine andere Bühne steht. */
export class GameEye implements Eye {
  constructor(private ctx: Ctx, /** rückt die Auswahl der Szene ins Bild */ private pick: () => void) {}
  private get view() { return this.ctx.game.kit?.view ?? null; } private get film() { const p = this.ctx.game.kit?.part<CutPart | null>('cutscene'); return p?.id ? p : null; } private get anim() { const p = this.ctx.game.kit?.part<AnimPart | null>('animation'); return p?.showing?.where === 'stage' ? p : null; }
  get ready() { const { game } = this.ctx, k = game.kit; return !!k && game.mode === 'edit' && (!!k.world || !!this.film || !!k.view.hub); }
  get scope(): string { const v = this.view; if (!v) return ''; const f = this.film; if (f) return `film:${f.id}`; const a = this.anim; if (a) return `figur:${a.showing!.figure}`; if (v.hub) return v.scope.startsWith('buehne') ? v.scope : 'buehne'; const s = this.ctx.game.kit?.world?.state.spec; return `szene:${s?.regionId ?? ''}#${s?.seed ?? 0}`; }
  /** hält die Kennung am Bild aktuell, damit auch andere Sprünge („Ins Bild rücken“) richtig gemerkt werden */
  sync() { const v = this.view; if (v) v.scope = this.scope; }
  pose(): Pose { const v = this.view!; return v.free ? { ...v.pose } : v.seen(); }
  set(p: Pose) { const v = this.view!; Object.assign(v.pose, p); if (!v.free && !v.director) v.free = true; const c = this.centre(); if (c) { const d = flight.dot({ x: c.x - p.x, y: c.y - p.y, z: c.z - p.z }, flight.basis(p.yaw, p.pitch).f); if (d > 0.05) v.far = d; } }
  size() { return this.view!.size; } get free() { const v = this.view; return !!v?.free && !v.director; }
  take() { const v = this.view!; if (v.director && this.ctx.commands.get('camera.look')?.when?.()) { v.takeOver(); void this.ctx.commands.run('camera.look').catch((e) => this.ctx.log('error', e.message)); return; } v.takeOver(); }
  get least() { return this.view?.hub ? 0.25 : this.film ? 0.4 : 1.4; }
  centre(): Point | null {
    const v = this.view; if (!v) return null; if (v.hub) return v.hub; const { film } = this; if (film) { if (v.grip && this.inside(v.grip.at)) return v.grip.at; /* Blickpunkt der Einstellung */ const [x, y, z] = film.pose().l; return { x, y, z }; } { const { selection, scene } = this.ctx, ref = selection.main, b = ref ? scene.source(ref)?.bounds?.(ref) : null; if (b && this.inside(b.center)) return b.center; }
    return this.floor(v.free ? v.pose : v.seen(), 0, 0);
  }
  private inside(c: Point) { const v = this.view!, s = v.project(c.x, c.y, c.z), { w, h } = v.size; return s.visible && s.x >= 0 && s.y >= 0 && s.x <= w && s.y <= h; }
  /** Stelle am Boden zu einer Blickrichtung, `a` nach rechts und `b` nach oben gekippt; über dem Horizont `null` */
  private floor(p: Pose, a: number, b: number): Point | null { const { r, u, f } = flight.basis(p.yaw, p.pitch), d = { x: f.x + r.x * a + u.x * b, y: f.y + r.y * a + u.y * b, z: f.z + r.z * a + u.z * b }, t = d.y ? -p.y / d.y : -1, most = 90 * (flight.spread(flight.WIDE_FOV) / flight.spread(p.fov)); return t > 0.05 && t < most ? { x: p.x + d.x * t, y: 0, z: p.z + d.z * t } : null; }
  under(x: number, y: number): Point | null {
    const v = this.view!, p = this.pose(), { w, h } = v.size, s = flight.spread(p.fov), a = ((x / w) * 2 - 1) * s * (w / h), b = (1 - (y / h) * 2) * s, { r, u, f } = flight.basis(p.yaw, p.pitch), at = (t: number): Point => ({ x: p.x + (f.x + r.x * a + u.x * b) * t, y: p.y + (f.y + r.y * a + u.y * b) * t, z: p.z + (f.z + r.z * a + u.z * b) * t });
    /* Auf einer Bühne zählt die Tiefe der Figur, in der Szene der Boden unter der Maus. */ if (v.hub) { const c = v.hub, t = flight.dot({ x: c.x - p.x, y: c.y - p.y, z: c.z - p.z }, f); return t > 0.05 ? at(t) : null; } return this.floor(p, a, b);
  }
  show(what: 'pick' | 'all') {
    const v = this.view!; if (v.hub?.show) { v.hub.show(what); return; } const flat = v.flat, film = this.film, anim = this.anim;
    if (what === 'pick') { if ((film || v.hub) && v.grip) { v.focus(v.grip.at.x, v.grip.at.y, v.grip.at.z, v.hub ? 0.35 : 1.1, v.hub ? 0.9 : 2); return; } if (film) { film.look(); return; } if (v.hub) { this.show('all'); return; } this.pick(); return; }
    if (film) { const was = { ...film.picked }; film.picked.cam = null; film.picked.role = null; try { film.look(); } finally { Object.assign(film.picked, was); } return; }
    if (v.hub) { /* dieselbe Entfernung wie beim Öffnen, aber von da, wo man gerade steht */ const was = this.pose(), c = { ...v.hub }; if (!anim) { v.focus(c.x, c.y, c.z, 1.4); return; } anim.frame(); const f = v.forward(), d = (c.x - v.pose.x) * f.x + (c.y - v.pose.y) * f.y + (c.z - v.pose.z) * f.z, p = flight.framed({ ...was, fov: flight.WIDE_FOV }, c, 1, 1, 0), b = flight.basis(was.yaw, was.pitch).f; Object.assign(v.pose, p, { x: c.x - b.x * d, y: c.y - b.y * d, z: c.z - b.z * d }); if (flat) Object.assign(v.pose, flight.lens(v.pose, d, was.fov)); return; }
    const all = this.span(); if (!all) return; /* Vom Boden aus gesehen stünde immer etwas davor: Der Überblick kommt von schräg oben. */ if (!flat && this.pose().pitch < 0.55) { v.remember(); if (!v.free) v.takeOver(); v.pose.pitch = 0.75; } v.focus(all.c.x, all.c.y, all.c.z, all.r); }
  /** Bespielte Fläche: der Held, alles Eigene und alle Figuren in seiner Nähe; auf einer leeren Karte die Karte selbst */
  private span(): { c: Point; r: number } | null {
    const { scene, game } = this.ctx, k = game.kit!, me = k.world?.actor(k.session!.localId); if (!k.world) return null; const at = me ? { x: me.x, z: me.z } : { x: k.world.map.w / 2, z: k.world.map.h / 2 }, l: Point[] = [{ x: at.x, y: 1, z: at.z }];
    for (const n of scene.list()) { if (n.hidden || !/^(actor|made|thing|use):/.test(n.ref)) continue; const t = scene.transform(n.ref)?.position; if (t && Math.hypot(t.x - at.x, t.z - at.z) < 34) l.push(t); }
    const xs = l.map((p) => p.x), zs = l.map((p) => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); return { c: { x: (x0 + x1) / 2, y: 0.5, z: (z0 + z1) / 2 }, r: Math.max(7, Math.hypot(x1 - x0, z1 - z0) / 2 + 1.5) * 0.7 };
  }
  remember() { this.sync(); this.view!.remember(); } recall(): Past | null { this.sync(); return this.view!.recall(); }
  get home() { const v = this.view, film = this.film; if (!v || !this.free) return null; if (film) return { label: 'Filmkamera', title: 'Freie Kamera beenden: Das Bild zeigt wieder, was der Film zeigt (C)', run: () => { film.free = false; } }; if (v.hub) return null; return { label: 'Spielkamera', title: 'Freie Kamera beenden: Das Bild zeigt wieder, was der Spieler sieht (F8)', run: () => { v.free = false; } }; }
}

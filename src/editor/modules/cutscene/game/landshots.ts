/**
 * Vorschaubilder der Räume eigener Gebiete. Jeder Raum wird im Leerlauf auf einer eigenen Filmbühne aufgebaut, in derselben Kulisse und im selben Licht wie später im Film,
 * einmal gezeichnet und wieder abgeräumt. Das Bild im Editor steht dabei still: Es wird im selben Atemzug wieder darübergezeichnet.
 */
import { landSet } from '../../../../pack/motion/landset';
import { landMap, landOf, landSpot } from '../../../../pack/motion/landspot';
import type { Land } from '../../../../data/lands';
import type { Steps } from '../../../../render/figures/core/tables';
import type { FilmSet } from '../../../../render/film/sets/common';
import { type Deps, FilmStage } from '../../../../render/film/stage';
import type { BackdropScene } from '../../../../render/backdrop';
import type { Kit } from '../../../game/kit';

const W = 288, H = 128, /** ms je Bild für den Aufbau */ SLICE = 14, /** Seitenverhältnis der Aufnahme */ WIDE = 1.78;
type Host = { back: BackdropScene | null; deps: Deps };

export class LandShots {
  private list: string[] = []; private done: (cut: string, picture: string) => void = () => {}; private st: FilmStage | null = null; private job: { cut: string; work: Steps<FilmSet> } | null = null; private taking = false;
  /** Fertige Bilder; ein geändertes Gebiet ist ein neues Objekt und beginnt ohne */ private readonly kept = new WeakMap<Land, Map<string, string>>();
  constructor(private readonly kit: Kit, private readonly host: Host) { kit.on('frame', () => { if (!this.taking) this.work(); }); }
  want(cuts: readonly string[], done: (cut: string, picture: string) => void): void {
    this.done = done; this.list = []; for (const cut of new Set(cuts)) { const land = landOf(cut)?.land, had = land && this.kept.get(land)?.get(cut); if (had) done(cut, had); else if (land) this.list.push(cut); }
    if (this.job && !this.list.includes(this.job.cut)) this.stop(); if (!this.list.length) this.stop();
  }
  private stop() { this.job = null; this.st?.dispose(); this.st = null; }
  private work() {
    const cut = this.list[0]; if (!cut) return; const at = landOf(cut); if (!at) { this.list.shift(); this.stop(); return; }
    try {
      if (!this.job) { this.stop(); this.st = new FilmStage(this.host.deps); this.job = { cut, work: landSet(this.st, at.land, at.room, at.map) }; }
      for (const end = performance.now() + SLICE; ;) { const r = this.job.work.next(); if (r.done) { const pic = this.shoot(r.value, at); let m = this.kept.get(at.land); if (!m) this.kept.set(at.land, (m = new Map())); m.set(cut, pic); r.value.dispose(); this.list.shift(); this.stop(); this.done(cut, pic); return; } if (r.value === 'wait' || performance.now() > end) return; }
    } catch (e) { /* ein Raum, der sich nicht bauen lässt, behält sein Zeichen */ console.warn('Bild eines Raums', e); this.list.shift(); this.stop(); }
  }
  /** Zeichnet den Raum und gleich danach wieder, was vorher zu sehen war */
  private shoot(set: FilmSet, at: NonNullable<ReturnType<typeof landOf>>): string {
    const { kit, host } = this, st = this.st!, back = host.back, cam = st.camera, far = landSpot(landMap(at.land, at.map), at.room)?.cam ?? 5, c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false })!; c.width = W; c.height = H;
    const scene: BackdropScene = { film: true, scene: st.scene, camera: cam, get theme() { return st.theme; }, dispose() { /* räumt `stop` auf */ },
      update() { set.group.visible = true; set.enter('bild'); set.update({ cut: 'bild', t: 1, dt: 0.016, live: 1, lift: 1e6 }); cam.fov = 46; cam.aspect = WIDE; cam.position.set(far * 0.3, 2.3, far * 0.92); cam.up.set(0, 1, 0); cam.lookAt(0, 0.9, -1.5); cam.updateProjectionMatrix(); st.settle(1); },
      drawn(p) { const k = Math.max(W / p.width, H / p.height), w = W / k, h = H / k; g.imageSmoothingQuality = 'high'; g.drawImage(p, (p.width - w) / 2, (p.height - h) / 2, w, h, 0, 0, W, H); } };
    this.taking = true; try { host.back = scene; kit.render.frame(kit.session, 0); } finally { host.back = back; try { this.restore(); } finally { this.taking = false; } } return c.toDataURL('image/jpeg', 0.84);
  }
  private restore() { const { host, kit } = this, env = (kit.render as unknown as { env: { theme: { exposure: number } } | null }).env, theme = host.back?.theme ?? env?.theme; if (theme) { (kit.render as unknown as { post?: { theme(t: unknown): void } }).post?.theme(theme); kit.parts.gl.toneMappingExposure = (theme as { exposure: number }).exposure; } kit.render.frame(kit.session, 0); kit.view.drawOverlay(); }
}

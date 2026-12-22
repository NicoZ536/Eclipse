/** Bossleiste mit Phasenmarken und Haltung sowie der Auftritt als gestochenes Band. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { EnemyId } from '../../contracts/ids';
import { Enemies } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle, setText } from '../core/dom';
import { StatusRow, fill } from './chips';
import { dip, type HudFrame, type HudPart } from './frame';
import { SealRow } from './seals';
import { DamageTrail, phaseNotches, roman } from './logic';

export class BossBar implements HudPart {
  readonly el: HTMLElement; private name = h('h3'); private phase = h('span.bb-ph'); private life = h('i.fill'); private trailEl = h('i.trail'); private shield = h('i.over'); private poise = h('i.fill'); private marks = h('span.bb-marks'); private poiseEl = h('div.bb-poise', this.poise);
  private statuses: StatusRow; private seals = new SealRow(); private light = h('p.bb-light'); private trail = new DamageTrail(); private id = 0; private met = false; private barEl: HTMLElement;
  constructor(ui: Ui) {
    this.statuses = new StatusRow(ui, { max: 6, tips: true, cls: 'mini' }); this.barEl = h('div.bb-bar', h('div.bb-in', this.trailEl, this.life, this.shield, h('i.engrave')), this.marks);
    this.el = h('div.bossbar', h('div.bb-head', this.name, this.phase), this.barEl, this.poiseEl, this.seals.el, this.light, this.statuses.el);
  }
  get visible() { return this.met; }
  private bind(a: Actor) {
    this.id = a.id; this.met = false; this.trail = new DamageTrail(); setText(this.name, a.name);
    this.marks.replaceChildren(...phaseNotches(Enemies.find(a.defId as EnemyId)?.boss?.phases).map((p) => h('i', { style: `left:${p * 100}%` })));
  }
  frame(f: HudFrame) {
    const a = f.boss; if (a && a.id !== this.id) this.bind(a); const up = !!a && !a.dead; if (up && !this.met && (a.hp < a.stats.maxHp || Math.hypot(a.x - f.eye.x, a.z - f.eye.z) < 15)) this.met = true; if (!a) this.met = false;
    const show = this.met && !!a && a.deadT < 1.2; setClass(this.el, 'on', show); if (!show || !a) return; const hp = a.dead ? 0 : a.hp / a.stats.maxHp, stun = a.action?.id === 'stagger' || a.poise <= 0;
    setClass(this.el, 'veiled', f.veiled); fill(this.life, hp); fill(this.trailEl, this.trail.step(hp, f.dt)); fill(this.shield, a.shield / a.stats.maxHp); fill(this.poise, a.maxPoise ? a.poise / a.maxPoise : 0); setClass(this.poiseEl, 'broken', stun); setClass(this.barEl, 'guarded', a.statuses.some((s) => s.id === 'invulnerable'));
    setText(this.phase, stun ? 'Taumelt' : a.boss && a.boss.phases > 1 ? `Phase ${roman(a.boss.phase)}` : '');
  }
  slow(f: HudFrame) { this.seals.update(f); setText(this.light, f.light); setStyle(this.light, 'display', f.light ? '' : 'none'); if (this.met && f.boss) this.statuses.update(f.boss.statuses); }
  event(e: SimEvent) {
    if (e.type === 'bossIntro') { this.met = true; if (e.actorId !== this.id) this.id = 0; }
    if (e.type === 'bossPhase') { this.met = true; dip(this.barEl, 500); }
    if (e.type === 'stagger' && e.actorId === this.id) dip(this.poiseEl, 300);
  }
}

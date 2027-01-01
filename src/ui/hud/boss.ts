/** Bossleiste mit Phasenmarken und Haltung sowie der Auftritt als gestochenes Band. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { EnemyId } from '../../contracts/ids';
import { Enemies } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, setFlag, setStyle, setText } from '../core/dom';
import { StatusRow, fill } from './chips';
import { dip, type HudFrame, type HudPart } from './frame';
import { SealRow } from './seals';
import { DamageTrail, phaseNotches, roman } from './logic';

/** Lebensmarken: Phasen eines Bosses oder die Wendung eines Zwischengegners */
const cuts = (id: EnemyId) => { const d = Enemies.find(id); return d?.boss?.phases ?? (d?.midboss ? [d.midboss.turn] : undefined); };

export class BossBar implements HudPart {
  readonly el: HTMLElement; private name = h('h3'); private phase = h('span.bb-ph'); private life = h('i.fill'); private trailEl = h('i.trail'); private shield = h('i.over'); private poise = h('i.fill'); private marks = h('span.bb-marks'); private poiseEl = h('div.bb-poise', this.poise);
  private statuses: StatusRow; private seals = new SealRow(); private light = h('p.bb-light'); private trail = new DamageTrail(); private id = 0; private met = false; /** Auftritt gemeldet, Leiste noch nicht gebunden */ private awaits = 0; private barEl: HTMLElement;
  constructor(ui: Ui) {
    this.statuses = new StatusRow(ui, { max: 6, tips: true, cls: 'mini' }); this.barEl = h('div.bb-bar', h('div.bb-in', this.trailEl, this.life, this.shield, h('i.engrave')), this.marks);
    this.el = h('div.bossbar', h('div.bb-head', this.name, this.phase), this.barEl, this.poiseEl, this.seals.el, this.light, this.statuses.el);
  }
  get visible() { return this.met; }
  private bind(a: Actor) {
    this.id = a.id; this.met = this.awaits === a.id; this.awaits = 0; this.trail = new DamageTrail(); setText(this.name, a.name);
    this.marks.replaceChildren(...phaseNotches(cuts(a.defId as EnemyId)).map((p) => h('i', { style: `left:${p * 100}%` })));
  }
  frame(f: HudFrame) {
    const a = f.boss; if (a && a.id !== this.id) this.bind(a); const up = !!a && !a.dead; if (up && !this.met && (a.hp < a.stats.maxHp || (!a.midboss && Math.hypot(a.x - f.eye.x, a.z - f.eye.z) < 15))) this.met = true; if (!a) this.met = false;
    const ph = a?.boss ?? a?.midboss, show = this.met && !!a && a.deadT < 1.2; setFlag(this.el, 'on', show); if (!show || !a) return; const hp = a.dead ? 0 : a.hp / a.stats.maxHp, stun = a.action?.id === 'stagger' || a.poise <= 0;
    setFlag(this.el, 'veiled', f.veiled); fill(this.life, hp); fill(this.trailEl, this.trail.step(hp, f.dt)); fill(this.shield, a.shield / a.stats.maxHp); fill(this.poise, a.maxPoise ? a.poise / a.maxPoise : 0); setFlag(this.poiseEl, 'broken', stun); setFlag(this.barEl, 'guarded', a.statuses.some((s) => s.id === 'invulnerable'));
    setText(this.phase, stun ? 'Taumelt' : ph && ph.phases > 1 ? `Phase ${roman(ph.phase)}` : '');
  }
  slow(f: HudFrame) { this.seals.update(f); setText(this.light, f.light); setStyle(this.light, 'display', f.light ? '' : 'none'); const rows = `${this.met && f.boss ? !!this.statuses.update(f.boss.statuses) : false}${f.light}`; if (rows !== this.rows) { this.rows = rows; f.space.stale = true; } }
  /** Zeilen unter der Leiste: Kommt oder geht eine, rückt alles darunter (Gezeiten, Meldungen), und der Platz wird gleich neu vermessen statt erst bei der nächsten Runde */ private rows = '';
  event(e: SimEvent) {
    if (e.type === 'bossIntro') { this.met = true; if (e.actorId !== this.id) this.id = 0; }
    if (e.type === 'midboss' && e.what !== 'down') { if (e.actorId !== this.id) this.awaits = e.actorId; else { this.met = true; if (e.what === 'turn') dip(this.barEl, 500); } }
    if (e.type === 'bossPhase') { this.met = true; dip(this.barEl, 500); }
    if (e.type === 'stagger' && e.actorId === this.id) dip(this.poiseEl, 300);
  }
}

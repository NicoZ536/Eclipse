/** Große Augenblicke: Ortsname, Bossauftritt, Phasenwechsel, Aufstieg, Gefallen, Ende des Laufs, Rand bei wenig Leben. */
import type { SimEvent } from '../../contracts/sim';
import type { EnemyId } from '../../contracts/ids';
import { Enemies, Regions } from '../../sim/registry';
import { BLEEDOUT } from '../../sim/combat/downed';
import { DIFFICULTY_NAME } from '../../meta/actions';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle, setText, type Child } from '../core/dom';
import { icon } from '../icons/icon';
import { part } from './chips';
import { alive, type HudFrame, type HudPart } from './frame';
import { roman, roomTitle } from './logic';
import { progressRing, sunburst } from './svg';
import type { XpTally } from './xp';

/** Zuletzt verlassener Ort, über den Neuaufbau der Anzeige hinweg */
const left = { region: '', at: -1e9 };

/** Zeigt Titel nacheinander; wichtige verdrängen gewöhnliche. */
export class Titles implements HudPart {
  readonly el = h('div.titles', { 'aria-live': 'polite' }); private queue: { el: HTMLElement; time: number; rank: number }[] = []; private cur: { el: HTMLElement; time: number; rank: number } | null = null; private t = 0; private rooms = 0;
  show(cls: string, time: number, rank: number, ...body: Child[]) {
    const item = { el: h('div.zone', { class: cls }, ...body), time, rank }; if (this.cur && rank > this.cur.rank) { this.queue = this.queue.filter((q) => q.rank >= rank); this.t = Math.max(this.t, this.cur.time - 0.35); }
    this.queue.push(item); if (this.queue.length > 3) this.queue.shift();
  }
  /** Ortsname, Bossfall oder Phasenwechsel im Bild oder gleich dran */
  get big() { return (this.cur?.rank ?? -1) >= 2 || this.queue.some((q) => q.rank >= 2); }
  /** Liefert false, wenn dieselbe Zuflucht nur neu aufgebaut wurde (Ausbau, anderer Begleiter): Dann entfällt der Titel. */
  region(f: HudFrame): boolean {
    const r = Regions.find(f.s.state.run.regionId), run = f.s.state.run; if (!r) return true; const rebuilt = left.region === r.id && run.phase === 'hub' && performance.now() - left.at < 1500, again = rebuilt || run.time > 20; this.here = r.id;
    if (!again) this.show('region', 4.6, 2, h('h2', r.name), h('div.zone-rule', h('i')), h('p', run.phase === 'hub' ? r.subtitle : `${r.subtitle} · ${DIFFICULTY_NAME[run.difficulty]}`)); this.rooms = run.discovered.length; return !rebuilt;
  }
  private here = '';
  dispose() { left.region = this.here; left.at = performance.now(); }
  frame(f: HudFrame) {
    if (this.cur) { this.t += f.dt; if (this.t > this.cur.time - 0.35) setClass(this.cur.el, 'out', true); if (this.t < this.cur.time) return; this.cur.el.remove(); this.cur = null; }
    const n = this.queue.shift(); if (n) { this.cur = n; this.t = 0; this.el.append(n.el); }
  }
  event(e: SimEvent, f: HudFrame) {
    if (e.type === 'room') {
      const r = f.s.map.rooms.find((x) => x.id === e.roomId), name = r ? roomTitle(r) : '';
      if (e.what === 'enter') { if (++this.rooms > 1 && name && r!.type !== 'start') this.show('room', 2.6, 0, h('h3', name)); }
      else if (e.what === 'cleared') this.show('note good', 1.7, 1, h('h3', 'Es ist still geworden')); else if (e.what === 'locked') this.show('note bad', 1.6, 1, h('h3', 'Kein Weg zurück')); else this.show('note bad', 1.5, 1, h('h3', 'Sie kommen'));
    } else if (e.type === 'bossPhase') this.show('phase', 2.2, 3, h('span.phase-n', roman(e.phase)), h('h3', PHASE_LINE[Math.min(PHASE_LINE.length - 1, Math.max(0, e.phase - 2))]!));
    else if (e.type === 'bossDown') { const d = Enemies.find(e.bossId)?.boss; this.show('fallen', 4.4, 4, h('h2', Enemies.find(e.bossId)?.name ?? ''), h('div.zone-rule', h('i')), h('p', d?.epitaph || 'Bezwungen')); }
  }
}
const PHASE_LINE = ['Die Finsternis hört zu', 'Nichts hält sie mehr zurück'];

/** Bossauftritt: Band mit Namen, während oben und unten schmale Schraffurbalken einlaufen. Die Steuerung bleibt frei. */
export class BossIntro implements HudPart {
  readonly el: HTMLElement; private name = h('h2'); private title = h('p'); private t = 0;
  constructor() { this.el = h('div.intro', h('i.lb.top'), h('div.intro-band', this.title, this.name), h('i.lb.bot')); }
  get playing() { return this.t > 0; }
  event(e: SimEvent) { if (e.type !== 'bossIntro') return; const d = Enemies.find(e.bossId as EnemyId); setText(this.name, d?.name ?? ''); setText(this.title, d?.boss?.title ?? ''); this.t = 3.4; setClass(this.el, 'on', true); }
  frame(f: HudFrame) { if (this.t > 0 && (this.t -= f.dt) <= 0) setClass(this.el, 'on', false); }
}

export class LevelUp implements HudPart {
  readonly el: HTMLElement; private n = h('b'); private t = 0; private level: number;
  constructor(private ui: Ui, private xp: XpTally) { this.level = xp.now().level; this.el = h('div.levelup', h('span.lu-rays', { html: sunburst() }), h('div.lu-n', this.n), h('div.lu-text', h('h3', 'Level erreicht'), h('p', 'Am Feuer warten neue Punkte auf dich'))); }
  slow() { const l = this.xp.now().level; if (l > this.level) { setText(this.n, String(l)); setClass(this.el, 'on', false); requestAnimationFrame(() => setClass(this.el, 'on', true)); this.t = 3.6; this.ui.audio.ui('levelup'); } this.level = l; }
  frame(f: HudFrame) { if (this.t > 0 && (this.t -= f.dt) <= 0) setClass(this.el, 'on', false); }
}

/** Eigener Held: Schraffur am Bildrand bei wenig Leben, Ring mit Restzeit am Boden, Schleier am Ende des Laufs. */
export class Fate implements HudPart {
  readonly el: HTMLElement; private edge = h('div.peril'); private hurt = h('div.peril.struck'); private down: HTMLElement; private ring = h('span.dn-ring', { html: progressRing() }); private sec = h('b.tnum'); private who = h('p'); private end = h('div.finale'); private ended = false; private pulse = 0;
  constructor(private ui: Ui) { this.down = h('div.downed', h('div.dn-dial', this.ring, icon('heart'), this.sec), h('h2', 'Am Boden'), this.who); this.el = h('div.hud-fate', this.edge, this.hurt, this.down, this.end); }
  frame(f: HudFrame) {
    const a = f.me, hp = a.hp / a.stats.maxHp, low = a.downed || a.dead ? 0.85 : Math.max(0, 1 - hp / 0.35); this.pulse += f.dt * (3 + low * 3);
    setStyle(this.edge, 'opacity', low > 0 ? (0.35 + low * 0.5 + (this.ui.app.settings.reducedMotion ? 0 : Math.sin(this.pulse) * 0.1)).toFixed(2) : '0');
    const down = a.downed && !a.dead && !this.ended; setClass(this.down, 'on', down); if (!down) return;
    const help = a.revive > 0; setClass(this.down, 'helped', help); part(this.ring, help ? a.revive : a.bleedout / BLEEDOUT); setText(this.sec, help ? `${Math.round(a.revive * 100)} %` : String(Math.ceil(a.bleedout)));
    const p = f.partner, name = p?.name ?? 'Jemand', up = alive(p); setText(this.who, help ? `${name} richtet dich auf` : up ? (p?.kind === 'companion' ? `${name} kämpft sich zu dir durch` : `${name} kann dich aufrichten`) : 'Niemand ist mehr da, der dir aufhilft');
  }
  event(e: SimEvent, f: HudFrame) {
    if (e.type === 'hit' && e.dstId === f.me.id && !e.dot && e.amount > 0 && !this.ui.app.settings.reducedMotion) this.hurt.animate([{ opacity: Math.min(0.9, 0.35 + (e.amount / f.me.stats.maxHp) * 3) }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
    if (e.type === 'runEnd') this.finish(e.victory, f);
  }
  finish(victory: boolean, f: HudFrame) {
    if (this.ended) return; this.ended = true; const region = Regions.find(f.s.state.run.regionId)?.name ?? '';
    this.end.className = `finale on ${victory ? 'won' : 'lost'}`; this.end.replaceChildren(h('span.fin-sun', { html: sunburst(72) }), h('h2', victory ? 'Die Finsternis weicht' : 'Die Glut verlischt'), h('div.zone-rule', h('i')), h('p', victory ? `${region}, befreit für eine Nacht` : 'Doch etwas trägt euch zurück ans Feuer'));
  }
}

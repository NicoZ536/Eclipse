/** Große Augenblicke: Ortsname, Bossauftritt, Phasenwechsel, Aufstieg, Gefallen, Ende des Laufs, Rand bei wenig Leben. */
import type { SimEvent } from '../../contracts/sim';
import type { EnemyId } from '../../contracts/ids';
import { Enemies, Regions } from '../../sim/registry';
import { huntOnly } from '../../sim/world/quiet';
import { BLEEDOUT } from '../../sim/combat/downed';
import { DIFFICULTY_NAME } from '../../meta/actions';
import type { Ui } from '../core/ctx';
import { questTitle } from '../panels/chapters/run';
import { h, setAlpha, setFlag, setStyle, setText, type Child } from '../core/dom';
import { icon } from '../icons/icon';
import { part } from './chips';
import { alive, bodyBox, dip, type HudFrame, type HudPart } from './frame';
import { INTRO_FADE, finaleLines, helpLine, phaseLine, roman, roomTitle } from './logic';
import { WAIT, type Notice, type Rank } from './herald';
import { measureSpace, Space, titleFits, type Rect, type Spot } from './space';
import { progressRing, sunburst } from './svg';
import type { XpTally } from './xp';

/** Zuletzt verlassener Ort, über den Neuaufbau der Anzeige hinweg */
const left = { region: '', at: -1e9 };

/** Eine Ansage samt ihrem Bild. `text`: Meldung des Spiels, die auch ohne Anzeige noch gilt; ohne ist es ein Titel dieser Welt. */
export interface Say extends Notice { make(): HTMLElement; text?: string; tone?: string; /** aus der laufenden Welt, nicht von der App */ world?: boolean; /** steht groß in der Bildmitte; Auftrag, Funde und Rufe treten solange zurück */ big?: boolean; /** beim Erscheinen */ cue?: () => void }

/**
 * Zeichnet die Ansagen, immer eine zur Zeit (Reihenfolge und Dauer: herald.ts). Kleine stehen an ihrem festen Platz unter Auftrag und Bossleiste,
 * große in der Bildmitte. Was gerade niemand sehen könnte, wartet: hinter Fenstern, beim Bossauftritt, am Boden, unter einer Einladung.
 */
const edges = (r: { left: number; top: number; right: number; bottom: number }): Rect => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }), linesOf = (el: HTMLElement): Rect[] => [...el.children].map((e) => edges(e.getBoundingClientRect()));
export class Titles implements HudPart {
  readonly el = h('div.titles', { role: 'status', 'aria-live': 'polite' }); private node: HTMLElement | null = null; private out: HTMLElement | null = null;
  constructor(private ui: Ui) {}
  private get says() { return this.ui.says; } private get cur() { return this.node ? this.says.current : null; }
  put(s: Say) { this.says.push(s); }
  show(cls: string, time: number, rank: Rank, ...body: Child[]) { const big = rank >= 3; this.put({ key: `${cls} ${body.map((b) => (b instanceof Element ? b.textContent : '')).join(' ')}`, rank, hold: time, least: Math.min(time, big ? 2.6 : 1.3), wait: rank === 0 ? WAIT[0] : big ? 9 : 3, big, make: () => h('div.zone', { class: cls }, ...body) }); }
  /** Ortsname, Bossfall oder Phasenwechsel im Bild oder gleich dran */
  get big() { return !!this.cur?.big || this.says.waiting.some((q) => q.big); }
  /** Irgendeine Ansage steht im Bild */ get showing() { return !!this.cur; }
  /** Der Ortsname steht im Bild: Randmarken treten solange zurück */ get naming() { return !!this.node?.classList.contains('region'); }
  /** Liefert false, wenn derselbe Ort nur neu aufgebaut wurde (Ausbau, anderer Begleiter, Mission zieht zum Server um): Dann entfällt der Titel. */
  region(f: HudFrame): boolean {
    const r = Regions.find(f.s.state.run.regionId), run = f.s.state.run; if (!r) return true; const rebuilt = left.region === r.id && performance.now() - left.at < 1500, again = rebuilt || run.time > 20; this.here = r.id;
    if (!again && f.s.map.scene) this.show('region', 4.6, 3, h('h2', 'Die alte Straße'), h('div.zone-rule', h('i')), h('p', 'Mitten in der Nacht')); else if (!again) this.show('region', 4.6, 3, h('h2', r.name), h('div.zone-rule', h('i')), h('p', run.phase === 'hub' ? r.subtitle : run.quest ? questTitle(run.quest.id) : [r.subtitle, DIFFICULTY_NAME[run.difficulty]].filter(Boolean).join(' · '))); this.rooms = run.discovered.length; return !rebuilt;
  }
  private here = ''; private rooms = 0;
  dispose() { left.region = this.here; left.at = performance.now(); this.says.clear((n) => !n.text); }
  /** Stand eben schon ein Boss im Bild? */ private facing = false;
  /** Kommt ein Gejagter wieder, gibt es keinen zweiten Auftritt: Eine wartende Siegesmeldung stünde sonst mitten in seinem Kampf */
  private face(f: HudFrame) { const now = alive(f.boss); if (now && !this.facing) this.says.clear((n) => n.key.startsWith('note good')); this.facing = now; }
  frame(f: HudFrame) {
    this.face(f); const { root } = this.ui, hidden = f.me.downed || root.classList.contains('hud-over') || root.classList.contains('noted') || root.classList.contains('toasts-1') /* Meldungen eines Fensters stehen noch an derselben Stelle */ || !!f.s.state.run.prolog?.dark; setFlag(this.el, 'held', hidden || this.quiet); if (hidden || this.quiet) return;
    if (!this.says.step(f.dt) && !(this.says.current && !this.node)) /* nach dem Umbau der Anzeige steht sie noch aus */ return; const old = this.node; if (old) { this.out?.remove(); this.out = old; setFlag(old, 'out', true); setTimeout(() => { old.remove(); if (this.out === old) this.out = null; }, 260); }
    const s = this.says.current; this.node = null; f.space.stale = true; if (!s) return; const node = s.make(); this.node = node; setFlag(node, 'after', !!old); setFlag(this.el, 'big', !!s.big); this.el.append(node); s.cue?.(); if (s.big) { this.settle(node, f); f.space.stale = true; /* gemessen ist dort ohne ihn: Rufe sollen ihn schon im nächsten Bild kennen */ }
  }
  /** Der Bossauftritt gehört dem Boss allein */ quiet = false;
  /** Der Titel steht unter Leiste und Auftrag, über dem Helden und neben den Tasten. Reicht der Platz nicht, wird er kleiner; passt er auch dann nicht über den Helden, deckt er lieber die Figuren zu als eine Leiste. */
  private settle(el: HTMLElement, f: HudFrame): boolean {
    const { space } = f; this.read(space); const body = (b: ReturnType<typeof bodyBox>): Rect => ({ x0: b.x - b.w / 2, y0: b.y - b.h, x1: b.x + b.w / 2, y1: b.y });
    const hero = body(bodyBox(f, f.eye)), boss = alive(f.boss) ? body(bodyBox(f, f.boss)) : null, toasts = [...this.ui.root.querySelectorAll('.bark.docked')].map((e) => edges(e.getBoundingClientRect())), calls = [...this.ui.root.querySelectorAll<HTMLElement>('.bark:not(.docked)')].filter((e) => e.offsetWidth && e.style.opacity !== '0').map((e) => edges(e.getBoundingClientRect())), reach = space.h * (this.ui.portrait ? 0.2 : 0.12), say = (k: string) => parseFloat(this.el.style.getPropertyValue(k)) || 0;
    const figures = boss ? [hero, boss] : [hero];
    // Neben die letzten Worte eines Gefallenen: Beides kommt im selben Augenblick
    if (calls.length) for (const size of [1, 0.9]) { el.style.cssText = `font-size:${size}rem;`; const dy = titleFits(space, linesOf(el), [...figures, ...calls, ...toasts], reach); if (dy !== null) { el.style.top = `${dy}px`; return true; } }
    for (const [avoid, far, dx] of [...(boss ? [[[hero, boss], reach, 0]] : []), [[hero], reach, 0], [[], space.h * 0.4, 0], [[], space.h * 0.4, null /* in den Platz der Ansagen, notfalls zweizeilig */]] as [Rect[], number, 0 | null][]) for (const size of avoid.length ? [1, 0.9, 0.8, 0.7] : [0.8, 0.7]) {
      el.style.cssText = `font-size:${size}rem;${dx === null ? `translate:${Math.round(say('--say-x') - space.w / 2)}px;max-width:${say('--say-w')}px;margin-inline:auto` : ''}`; const dy = titleFits(space, linesOf(el), [...avoid, ...toasts], far); if (dy !== null) { el.style.top = `${dy}px`; return true; }
    }
    el.style.top = `${Math.max(0, say('--say-y') - el.getBoundingClientRect().top)}px`; return false; // nirgends frei: wenigstens unter die Leiste, mitten zwischen die Nachbarn
  }
  /** Der Auftrag tritt zurück, solange ein Titel steht, und er selbst steht sich nicht im Weg */
  private read(space: Space) { measureSpace(space, this.ui.root, this.ui.phone ? '.objective,.fd,.soc-heard,.zone' : '.objective,.zone'); }
  /** Erst danach kam etwas dazu, etwa die Bossleiste samt Zuständen: Der Titel rückt nach, statt darauf liegen zu bleiben. */ private probe = new Space();
  measured(f: HudFrame) {
    if (!this.node || !this.cur?.big || this.el.classList.contains('held')) return; this.read(this.probe);
    if (titleFits(this.probe, linesOf(this.node), [], 0) === null) { this.settle(this.node, f); f.space.stale = true; }
  }
  event(e: SimEvent, f: HudFrame) {
    if ((e.type === 'death' && e.boss) || (e.type === 'midboss' && e.what === 'down')) this.says.outdate((n) => !!n.world && n.tone === 'info'); // Kampfhinweise zu ihm haben sich erledigt
    if (f.busy && e.type !== 'bossDown') return; // hinter einem Fenster sähe es niemand
    if (e.type === 'room') {
      const r = f.s.map.rooms.find((x) => x.id === e.roomId), name = r ? roomTitle(r) : '';
      if (e.what === 'enter') { if (++this.rooms > 1 && name && r!.type !== 'start') this.show('room', 2.6, 0, h('h3', name)); }
      else if (e.what === 'cleared') { if (!alive(f.boss)) /* der Zwischengegner steht noch oder tritt gerade erst an */ this.show('note good', 1.7, 1, h('h3', 'Alle Gegner besiegt')); } else if (e.what === 'locked') this.show('note bad', 1.6, 2, h('h3', 'Kein Weg zurück')); else this.show('note bad', 1.5, 2, h('h3', 'Sie kommen'));
    } else if (e.type === 'bossPhase') { const line = phaseLine(e.phase, f.s.state.run, e.bossId); if (line) this.show('phase', 2.4, 4, h('span.phase-n', roman(e.phase)), h('h3', line)); }
    else if (e.type === 'midboss') { if (e.what === 'intro') this.says.clear((n) => n.key.startsWith('note good')); if (e.what === 'turn') this.show('note bad', 1.8, 2, h('h3', phaseLine(2, {})!)); else if (e.what === 'down') this.show('fallen', 3.2, 4, h('h2', Enemies.find(e.midboss)?.name ?? ''), h('div.zone-rule', h('i')), h('p', 'Besiegt')); }
    else if (e.type === 'bossDown') { const d = Enemies.find(e.bossId)?.boss; this.show('fallen', 4.4, 4, h('h2', Enemies.find(e.bossId)?.name ?? ''), h('div.zone-rule', h('i')), h('p', d?.epitaph || 'Besiegt')); }
  }
}

/** Bossauftritt: Tafel mit Namen, während oben und unten schmale Schraffurbalken einlaufen. Sie steht dort, wo der Boss nicht steht. Die Steuerung bleibt frei. */
export class BossIntro implements HudPart {
  readonly el: HTMLElement; private name = h('h2'); private title = h('p'); private band = h('div.intro-band', this.title, this.name); private t = 0; private moves = 0; private look = 0;
  constructor() { this.el = h('div.intro', h('i.lb.top'), this.band, h('i.lb.bot')); }
  get playing() { return this.t > 0; }
  event(e: SimEvent) { const mid = e.type === 'midboss' && e.what === 'intro'; if (e.type !== 'bossIntro' && !mid) return; const d = Enemies.find((e.type === 'bossIntro' ? e.bossId : (e as { midboss: string }).midboss) as EnemyId); setText(this.name, d?.name ?? ''); setText(this.title, (d?.boss ?? d?.midboss)?.title ?? ''); this.t = mid ? 2.6 : 3.4; this.moves = 3; this.look = 0; setFlag(this.el, 'on', true); }
  frame(f: HudFrame) {
    if (this.t <= 0) return; if ((this.t -= f.dt) <= INTRO_FADE) { setFlag(this.el, 'on', false); return; }
    if (!this.moves || !f.boss || f.busy || (this.look -= f.dt) > 0) return; this.look = 0.4;
    // Anteil der Figur, den die Tafel in der jeweiligen Lage verdeckt; gewechselt wird nur, wenn es wirklich hilft
    const b = bodyBox(f, f.boss), ring = b.h * 0.3; b.y += ring; b.h += ring; // samt Zielring am Boden
    const t = document.querySelector('.t-pill.on,.prompt.on')?.getBoundingClientRect(), key = t && { x: t.left + t.width / 2, y: t.bottom, w: t.width, h: t.height }; // „Truhe öffnen“ und dergleichen läge mitten auf dem Namen
    const me = bodyBox(f, f.eye), hidden = (high: boolean) => {
      setFlag(this.el, 'at-top', high); const r = this.band.getBoundingClientRect(), over = (q: { x: number; y: number; w: number; h: number }) => Math.max(0, Math.min(r.right, q.x + q.w / 2) - Math.max(r.left, q.x - q.w / 2)) * Math.max(0, Math.min(r.bottom, q.y) - Math.max(r.top, q.y - q.h)); return over(b) + over(me) + (key ? over(key) * 4 : 0);
    };
    const first = this.moves === 3, was = !first && this.high, now = hidden(was), swap = now > 0 && hidden(!was) < now * 0.6;
    this.high = swap ? !was : was; setFlag(this.el, 'at-top', this.high); if (first || swap) this.moves--; if (swap && !first) dip(this.band, 200);
  }
  private high = false;
}

/** Aufstieg: Ton und Licht am Helden sofort, die Tafel, sobald die Ansage an der Reihe ist */
export class LevelUp implements HudPart {
  private level: number;
  constructor(private ui: Ui, private xp: XpTally, private titles: Titles) { this.level = xp.now().level; }
  slow() {
    const l = this.xp.now().level; if (l > this.level) {
      this.ui.audio.ui('levelup'); this.ui.render.levelUp?.(this.ui.app.session?.localId ?? 0);
      this.titles.put({ key: `level ${l}`, rank: 3, hold: 4, least: 2.6, wait: Infinity, make: () => h('div.zone.levelup', h('div.lu-n', h('span.lu-rays', { html: sunburst() }), h('b', String(l))), h('div.lu-text', h('h3', 'Level erreicht'), h('p', 'Neue Punkte kannst du am Feuer verteilen'))) });
    } this.level = l;
  }
}

const NONE: readonly Rect[] = [];
/** Eigener Held: Schraffur am Bildrand bei wenig Leben, Ring mit Restzeit am Boden, Schleier am Ende des Laufs. */
export class Fate implements HudPart {
  readonly el: HTMLElement; private edge = h('div.peril'); private hurt = h('div.peril.struck'); private down: HTMLElement; private ring = h('span.dn-ring', { html: progressRing() }); private sec = h('b.tnum'); private who = h('p'); private end = h('div.finale'); private ended = false; private pulse = 0; /** Sekunden, die der Trefferrand nach dem letzten Treffer bereitliegt: Im Kampf muss er so nicht je Treffer neu gezeichnet werden */ private sting = 0; private placed = ''; private look = 0;
  constructor(private ui: Ui) { this.down = h('div.downed', h('div.dn-dial', this.ring, icon('heart'), this.sec), h('div.dn-text', h('h2', 'Am Boden'), this.who)); this.el = h('div.hud-fate', this.edge, this.hurt, this.down, this.end); }
  frame(f: HudFrame) {
    const a = f.me, hp = a.hp / a.stats.maxHp, low = a.dead ? 0.25 : a.downed ? 0.85 : Math.max(0, 1 - hp / 0.35); this.pulse += f.dt * (3 + low * 3);
    // Die Ebene liegt nur im Bild, solange sie etwas zeigt; der Puls ändert allein ihre Deckkraft
    setStyle(this.edge, 'display', low > 0 ? 'block' : ''); if (low > 0) setAlpha(this.edge, 0.35 + low * 0.5 + (this.ui.app.settings.reducedMotion || a.dead ? 0 : Math.sin(this.pulse) * 0.1));
    if (this.sting > 0 && (this.sting -= f.dt) <= 0) setStyle(this.hurt, 'display', '');
    const mission = f.s.state.run.prolog, down = a.downed && !a.dead && !this.ended && mission?.step !== 'many'; /* „Zu viele“ ist keine Niederlage */ setFlag(this.down, 'on', down); if (!down) { this.placed = ''; return; }
    const help = f.mends.helped(a); setFlag(this.down, 'helped', help); part(this.ring, help ? a.revive : a.bleedout / BLEEDOUT); setText(this.sec, help ? `${Math.round(a.revive * 100)} %` : mission ? '' : String(Math.ceil(a.bleedout)));
    const line = mission && !f.party.some((m) => alive(m.actor)) ? '' : helpLine(f.party, a, help); setText(this.who, line); if (line !== this.placed || (this.look -= f.dt) <= 0) { this.placed = line; this.look = 0.5; this.settle(f); }
  }
  /** Die Tafel steht über dem Helden und weicht Leisten, Gruppe, Joystick und Tasten aus. */
  private settle(f: HudFrame) {
    const { space } = f, w = this.down.offsetWidth, ht = this.down.offsetHeight, b = bodyBox(f, f.me); measureSpace(space, this.ui.root, '.downed'); this.spot.x = space.w / 2; this.spot.y = Math.max(ht + space.h * 0.12, Math.min(b.top - 8, space.h * (this.ui.portrait ? 0.4 : 0.36)));
    if (!this.free(f, w, ht)) space.fit(this.spot, w, ht, 1e4); setStyle(this.down, 'transform', `translate3d(${(this.spot.x - w / 2).toFixed(0)}px,${(this.spot.y - ht).toFixed(0)}px,0)`); space.stale = true;
  }
  /** Nächster ganz freier Platz: erst auf der Höhe des Helden, dann schrittweise darunter und darüber, zuletzt seitlich */
  private free(f: HudFrame, w: number, ht: number): boolean {
    const { space } = f, { x, y } = this.spot, low = space.h - space.safe.b - 8;
    for (const dx of [0, 0.08, -0.08, 0.16, -0.16]) for (let d = 0; d < space.h * 0.6; d += 8) for (const at of [y + d, y - d]) { const mx = x + dx * space.w; if (at - ht < 6 || at > low || space.clash(mx, at, w + 8, ht + 8, NONE) === 2) continue; this.spot.x = mx; this.spot.y = at; return true; }
    return false;
  }
  private spot: Spot = { x: 0, y: 0 };
  event(e: SimEvent, f: HudFrame) {
    if (e.type === 'hit' && e.dstId === f.me.id && !e.dot && e.amount > 0 && !this.ui.app.settings.reducedMotion) { this.sting = 8; setStyle(this.hurt, 'display', 'block'); this.hurt.animate([{ opacity: Math.min(0.9, 0.35 + (e.amount / f.me.stats.maxHp) * 3) }, { opacity: 0 }], { duration: 380, easing: 'ease-out' }); }
    if (e.type === 'runEnd') this.finish(e.victory, f);
  }
  finish(victory: boolean, f: HudFrame) {
    if (this.ended) return; this.ended = true; if (f.s.map.scene) return; /* dort geht es ohne Tafel weiter */ const { run } = f.s.state, r = Regions.find(run.regionId), fin = finaleLines(victory, r?.id === 'citadel', (run.bossDown && r?.boss && Enemies.find(r.boss)?.name) || '', huntOnly(run), !!run.quest && run.quest.step !== 'boss');
    this.end.className = `finale on ${victory ? 'won' : 'lost'}`; this.end.replaceChildren(h('span.fin-sun', { html: sunburst(72) }), h('h2', fin.title), h('div.zone-rule', h('i')), h('p', fin.text));
  }
}

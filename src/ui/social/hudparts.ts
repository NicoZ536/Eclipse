/** Andere Menschen in der Spielanzeige: Namen über Besuchern, Sprechblasen, die Taste zum Ansprechen, der verblassende Verlauf und die Sprechtaste am Telefon. */
import type { ChatLine, Visitor } from '../../contracts/social';
import type { Actor } from '../../contracts/sim';
import { nearestInteractable } from '../../sim/world/interactables';
import type { Ui } from '../core/ctx';
import { h, setAlpha, setFlag, setPlace, setStyle, setText, setVar } from '../core/dom';
import { memberFor } from '../core/party';
import { icon } from '../icons/icon';
import { alive, bodyBox, keyFor, lerpX, lerpZ, type HudFrame, type HudPart } from '../hud/frame';
import { besideBody, cling, type Rect, type Spot } from '../hud/space';
import type { Point } from '../hud/project';
import { chatOn, hasListeners, isMine, shorten, showsLine } from './logic';
import { className, nameColor } from './parts';
import { QUICK } from './words';

/** Höhe von Namen und Blasen über dem Boden (m) */ const HEAD = 2.1, FAR = 17;
export interface Seat { x: number; z: number }
/** Orte der Besucher je Bild: am liebsten von der gezeichneten Figur, sonst weich aus den Ortsmeldungen. */
export class Seats {
  readonly at = new Map<string, Seat>();
  frame(f: HudFrame, list: readonly Visitor[]) {
    const bodies = f.s.visitors ?? [], k = 1 - Math.exp(-f.dt * 10), taken = new Set<Actor>(); for (const id of this.at.keys()) if (!list.some((v) => v.id === id)) this.at.delete(id);
    for (const v of list) {
      let body: Actor | null = null, bd = 5; for (const b of bodies) { if (taken.has(b) || b.defId !== v.hero.classId || (b.tint ?? 0) !== v.tint) continue; const d = Math.hypot(b.x - v.x, b.z - v.z) - (b.name === v.hero.name || b.name === v.name ? 2 : 0); if (d < bd) { bd = d; body = b; } }
      const o = this.at.get(v.id); if (body) { taken.add(body); const x = lerpX(body, f.s), z = lerpZ(body, f.s); if (o) { o.x = x; o.z = z; } else this.at.set(v.id, { x, z }); } else if (!o || Math.hypot(o.x - v.x, o.z - v.z) > 8) this.at.set(v.id, { x: v.x, z: v.z }); else { o.x += (v.x - o.x) * k; o.z += (v.z - o.z) * k; }
    }
  }
}
/** Wer zuerst einen Platz für seinen Namen bekommt: der Ansprechbare, die Gruppe, Freunde, dann die Nächsten. */
export const nameRank = (v: Pick<Visitor, 'id' | 'inParty' | 'friend'>, near: string | undefined, d: number) => (v.id === near ? 0 : v.inParty ? 100 : v.friend ? 200 : 300) + Math.min(99, Math.round(d / 2) * 2);

interface Tag { el: HTMLElement; name: HTMLElement; sub: HTMLElement; w: number; h: number; /** Abstand zum Kopf: Nur das Ausweichen gleitet, der Name selbst klebt an der Figur */ x: number; y: number; key: string; shown: number; rank: number; seat: Seat }
export class VisitorNames implements HudPart {
  readonly el = h('div.soc-names', { 'aria-hidden': 'true' }); private tags = new Map<string, Tag>(); private o: Spot = { x: 0, y: 0 }; private q: Point = { x: 0, y: 0, visible: false }; private order: Tag[] = [];
  constructor(private ui: Ui, private seats: Seats) {}
  refresh() { for (const t of this.tags.values()) { t.key = ''; t.w = 0; } }
  private tag(id: string, seat: Seat): Tag { let t = this.tags.get(id); if (!t) { const name = h('b'), sub = h('small'); t = { el: h('div.soc-tag', name, sub), name, sub, w: 0, h: 0, x: NaN, y: NaN, key: '', shown: 0, rank: 0, seat }; this.tags.set(id, t); this.el.append(t.el); } t.seat = seat; return t; }
  frame(f: HudFrame) {
    const s = this.ui.app.social, hub = f.s.state.run.phase === 'hub' && this.ui.app.settings.showOthers !== false, list = hub ? s.visitors : []; this.seats.frame(f, list); const near = s.nearby?.id, { o, q, order } = this; order.length = 0;
    for (const [id, t] of this.tags) if (!list.some((v) => v.id === id)) { t.el.remove(); this.tags.delete(id); }
    for (const v of list) {
      const seat = this.seats.at.get(v.id)!, t = this.tag(v.id, seat), key = `${v.name}|${v.id === near}|${v.friend}|${v.inParty}`; if (key !== t.key) { t.key = key; t.w = 0; setText(t.name, v.name); setFlag(t.name, 'long', v.name.length > 11); setText(t.sub, v.id === near ? `${className(v.hero.classId)}, Level\u00a0${v.hero.level}` : ''); setFlag(t.el, 'near', v.id === near); setFlag(t.el, 'friend', v.friend); setFlag(t.el, 'crew', v.inParty); setVar(t.el, '--c', v.inParty ? nameColor(this.ui, v.id) ?? 'var(--partner)' : 'var(--moon)'); }
      t.rank = nameRank(v, near, Math.hypot(seat.x - f.eye.x, seat.z - f.eye.z)); order.push(t);
    }
    order.sort((a, b) => a.rank - b.rank); for (const t of order) if (!t.w) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight + 2; }
    for (const t of order) {
      f.cam.at(t.seat.x, HEAD, t.seat.z, q); const far = t.rank >= 300 && Math.hypot(t.seat.x - f.eye.x, t.seat.z - f.eye.z) > FAR; o.x = q.x; o.y = q.y; const free = q.visible && !far && f.space.fit(o, t.w, t.h, t.rank < 300 ? 54 : 26, true); if (free) f.space.claim(o.x, o.y, t.w, t.h);
      const k = Number.isNaN(t.x) || t.shown <= 0 ? 1 : 1 - Math.exp(-f.dt * 14); if (free) cling(t, o, q.x, q.y, k); t.shown = Math.max(0, Math.min(1, t.shown + (free ? f.dt : -f.dt) * 6)); setAlpha(t.el, t.shown); setStyle(t.el, 'display', t.shown > 0 ? '' : 'none'); if (t.shown > 0) setPlace(t.el, q.x + t.x, q.y + t.y, ' translate(-50%,-100%)');
    }
  }
}

interface Bubble { el: HTMLElement; who: string; t: number; w: number; h: number; /** Abstand zur Figur, wie beim Namen */ x: number; y: number; side: number }
export class SpeechBubbles implements HudPart {
  readonly el = h('div.soc-says', { 'aria-hidden': 'true' }); private list: Bubble[] = []; private o: Spot = { x: 0, y: 0 }; private off: () => void; private q: Point = { x: 0, y: 0, visible: false }; private waiting: ChatLine[] = [];
  constructor(private ui: Ui, private seats: Seats) { this.off = ui.app.social.on('line', (l) => { if (l.ch !== 'friend') this.waiting.push(l); if (this.waiting.length > 6) this.waiting.shift(); }); }
  dispose() { this.off(); }
  /** Kennung → Figur in dieser Welt */
  static actorOf(ui: Ui, f: HudFrame, id: string): Actor | null { const p = ui.app.social.party; if (id === p?.you || id === 'me') return f.me; if (p) for (const m of f.party) if (m.human && memberFor(p, m.actor)?.id === id) return m.actor; return null; }
  private spot(f: HudFrame, id: string): { x: number; y: number; w: number; h: number } | null {
    const a = SpeechBubbles.actorOf(this.ui, f, id); if (a) return a.dead ? null : bodyBox(f, a); const s = this.seats.at.get(id); if (!s) return null; f.cam.at(s.x, 0, s.z, this.q); const y = this.q.y; f.cam.at(s.x, HEAD + 0.35, s.z, this.q); return { x: this.q.x, y, w: (y - this.q.y) * 0.5, h: y - this.q.y + 8 };
  }
  private say(l: ChatLine, f: HudFrame) {
    const s = this.ui.app.social; if (!showsLine(l, s.muted, chatOn(this.ui.app.settings))) return; const who = isMine(l, s.party, this.ui.app.account.state.name) ? s.party?.you ?? 'me' : l.from.id; if (!this.spot(f, who)) return;
    let b = this.list.find((x) => x.who === who); if (!b) { if (this.list.length >= (this.ui.phone ? 3 : 6)) { b = this.list.reduce((m, x) => (x.t < m.t ? x : m)); } else { b = { el: h('p.soc-say'), who, t: 0, w: 0, h: 0, x: NaN, y: 0, side: -1 }; this.list.push(b); this.el.append(b.el); } }
    const quick = l.quick ? QUICK[l.quick] : null, text = quick?.text ?? shorten(l.text, 90), color = who === s.party?.you || who === 'me' ? 'var(--gold)' : nameColor(this.ui, who) ?? 'var(--moon)'; b.who = who; b.el.className = `soc-say${quick ? ' quick' : ''}`; b.el.style.setProperty('--c', color); b.el.replaceChildren(...(quick ? [icon(quick.icon)] : []), document.createTextNode(text));
    setStyle(b.el, 'display', ''); b.t = quick ? 3.2 : 2.8 + Math.min(5, text.length * 0.06); b.w = b.el.offsetWidth; b.h = b.el.offsetHeight + 8; b.x = NaN; b.side = -1;
  }
  frame(f: HudFrame) {
    for (const l of this.waiting.splice(0)) this.say(l, f); const { o } = this, { space } = f, mark = space.used, put: Rect[] = [];
    for (const b of this.list) {
      if (b.t <= 0) continue; b.t -= f.dt; const at = b.t > 0 ? this.spot(f, b.who) : null; if (!at) { b.t = 0; setStyle(b.el, 'display', 'none'); continue; }
      const side = besideBody(space, o, at, b.w, b.h, b.side), k = Number.isNaN(b.x) || side !== b.side ? 1 : 1 - Math.exp(-f.dt * 16); if (side >= 0) { cling(b, o, at.x, at.y, k); b.side = side; const x = at.x + b.x, y = at.y + b.y; space.claim(x, y, b.w, b.h); put.push({ x0: x, y0: y, x1: b.w, y1: b.h }); setPlace(b.el, x, y, ' translate(-50%,-100%)'); setFlag(b.el, 'away', side > 0); }
      setAlpha(b.el, side < 0 ? 0 : Math.min(1, b.t / 0.3));
    }
    space.used = mark; for (const r of put) space.hold(r.x0, r.y0, r.x1, r.y1);
  }
}

/** Jemand steht in Reichweite: eine Taste, dahinter die Auswahl. Dieselbe Taste wie „Interagieren“, solange dort nichts anderes liegt. */
export class NearButton implements HudPart {
  readonly el: HTMLButtonElement; private text = h('span'); private key = h('kbd'); private id = '';
  constructor(private ui: Ui) { this.el = h<HTMLButtonElement>('button.soc-near', { type: 'button', onclick: () => { ui.click(); if (this.id) ui.open('person', this.id); } }, icon('duo'), this.text, this.key); this.refresh(); }
  refresh() { setText(this.key, keyFor(this.ui, 'interact')); }
  slow(f: HudFrame) {
    const v = this.ui.app.settings.showOthers === false || f.s.state.run.phase !== 'hub' || !alive(f.me) ? null : this.ui.app.social.nearby; setFlag(this.el, 'on', !!v); this.id = v?.id ?? ''; if (!v) return;
    setText(this.text, v.name); this.el.setAttribute('aria-label', `${v.name} ansprechen`); setStyle(this.key, 'display', f.touch || nearestInteractable(f.s.state.interactables, f.me.x, f.me.z) ? 'none' : '');
  }
}

interface Note { el: HTMLElement; /** seit wann sie zu lesen ist */ since: number; until: number }
/** Letzte Zeilen über dem Spiel, die von selbst verblassen. In der Zuflucht nur, was keine Sprechblase zeigen kann. */
export class ChatLog implements HudPart {
  readonly el = h('div.soc-lines', { role: 'log', 'aria-live': 'polite', 'aria-label': 'Nachrichten' }); private notes: Note[] = []; private off: () => void; private fresh: ChatLine[] = []; private rang = -9;
  constructor(private ui: Ui) { this.off = ui.app.social.on('line', (l) => { this.fresh.push(l); if (this.fresh.length > 8) this.fresh.shift(); }); }
  dispose() { this.off(); }
  slow(f: HudFrame) {
    const { app } = this.ui, s = app.social, most = this.ui.phone ? (this.ui.portrait ? 1 : 2) : f.space.h < 45 * parseFloat(document.documentElement.style.fontSize || '16') ? 3 : 6; for (const n of this.notes) if (f.stage && this.ui.phone) { n.until += 0.1; n.since += 0.1; } // ein großer Titel verdeckt sie: Sie warten
    // Auf dem Telefon ist nur für wenige Platz: Die nächste kommt, sobald man die älteste lesen konnte
    while (this.fresh.length) {
      if (this.ui.phone && this.notes.length >= most && f.now - this.notes[0]!.since < 2.6) break; const l = this.fresh.shift()!;
      if (!showsLine(l, s.muted, chatOn(app.settings))) continue; const own = isMine(l, s.party, app.account.state.name); if (!own && f.now - this.rang > 1) { this.rang = f.now; this.ui.audio.ui(l.quick ? 'ui_quick' : 'ui_message'); }
      if (f.s.state.run.phase === 'hub' && l.ch !== 'friend' && (own || s.visitors.some((v) => v.id === l.from.id))) continue; if (own && l.ch === 'friend') continue; const quick = l.quick ? QUICK[l.quick] : null, color = own ? 'var(--gold)' : nameColor(this.ui, l.from.id) ?? 'var(--moon)';
      const el = h('p.soc-heard', { class: l.ch, style: `--c:${color}` }, l.ch === 'friend' ? icon('heart') : null, h('b', own ? 'Du' : l.from.name), ' ', quick?.text ?? shorten(l.text, this.ui.phone ? 80 : 160)); this.el.append(el); f.space.stale = true; this.notes.push({ el, since: f.now, until: f.now + 6 + Math.min(4, l.text.length * 0.04) }); while (this.notes.length > most) this.notes.shift()!.el.remove();
    }
    for (const n of this.notes) setFlag(n.el, 'out', f.now > n.until); while (this.notes[0] && f.now > this.notes[0].until + 0.6) this.notes.shift()!.el.remove();
  }
}

/** Sprechtaste am Telefon: links, wo der Daumen ohnehin lenkt. Allein gibt es sie nicht. */
export class TalkKey implements HudPart {
  readonly el: HTMLButtonElement; private badge = h('b.badge');
  constructor(private ui: Ui) { this.el = h<HTMLButtonElement>('button.soc-key', { type: 'button', title: 'Schnellnachrichten', 'aria-label': 'Schnellnachrichten und Schreiben', onclick: () => ui.quickbar() }, icon('chat'), this.badge); }
  slow(f: HudFrame) { const s = this.ui.app.social, n = s.unread.party + (chatOn(this.ui.app.settings) ? s.unread.near : 0), on = f.touch && (hasListeners(s, f.party.some((m) => m.human)) || s.unread.party > 0); setFlag(this.el, 'on', on); setText(this.badge, n ? (n > 9 ? '9+' : String(n)) : ''); setStyle(this.badge, 'display', n ? '' : 'none'); }
}

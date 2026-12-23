/** Einführungshinweise: eine Zeile, je Gerät mit der wirklichen Taste, einmalig. */
import type { ActionId } from '../../contracts/meta';
import type { Interactable, SimEvent } from '../../contracts/sim';
import { Abilities } from '../../sim/registry';
import { nearestInteractable } from '../../sim/world/interactables';
import { waitsForPeace } from '../../input/touch/action';
import type { Ui } from '../core/ctx';
import { h, setFlag, type Child } from '../core/dom';
import { nearestFallen } from '../core/party';
import { reviveTarget } from './prompt';
import { alive, setKey, type HudFrame, type HudPart } from './frame';
import { HintGuide, type HintId, type HintSense } from './hintlogic';

type Say = (k: (a: ActionId) => Child, moveKeys: Child, n: Now) => Child[];
/** Was der Touch-Text vom Augenblick braucht */
interface Now { /** Hand am Joystick */ side: string; /** Beschriftung des Aktionsschilds */ thing: string; hold: boolean; /** Gefährte in Reichweite */ near: boolean; /** Name des Gefallenen, wenn mehrere mitspielen */ who: string; /** Nur Schwert und Schild werfen parierte Geschosse zurück (sim/combat/guard) */ shield: boolean }
/** [Maus/Gamepad, Touch]. Auf dem Telefon passen gut 40 Zeichen auf eine Zeile. „Schild“ heißt immer die Blocktaste. */
const TEXT: Record<HintId, [Say, string | ((n: Now) => string)]> = {
  move: [(_k, m) => ['Bewege dich mit ', m], (n) => `Ziehe ${n.side}, um dich zu bewegen`],
  attack: [(k) => [k('attack'), ' greift an. Halte gedrückt, um weiter zuzuschlagen'], 'Tippe auf die Waffe, um zuzuschlagen'],
  heavy: [(k) => [k('heavy'), ' ist dein schwerer Angriff. Er bricht die Haltung'], 'Halte die Waffe für einen schweren Angriff'],
  dodge: [(k) => ['Weiche mit ', k('dodge'), ' aus, bevor die rote Fläche voll ist'], 'Rot am Boden: Tippe auf Ausweichen'],
  abilities: [(k) => [k('ability1'), k('ability2'), k('ability3'), k('ability4'), ' setzen deine Fähigkeiten ein'], 'Fähigkeit antippen oder zum Zielen ziehen'],
  potion: [(k) => ['Du hast wenig Leben. Mit ', k('potion'), ' trinkst du einen Heiltrank'], 'Wenig Leben: Tippe auf den Heiltrank'],
  interact: [(k) => [k('interact'), ' benutzt, was vor dir liegt'], (n) => (n.hold ? `Halte unten „${n.thing}“ gedrückt` : `Tippe unten auf „${n.thing}“`)],
  block: [(k, _m, n) => [k('guard'), n.shield ? ' hebt den Schild. Drückst du erst kurz vor dem Treffer, parierst du und wirfst Geschosse zurück' : ' hebt die Deckung. Drückst du erst kurz vor dem Treffer, parierst du und erleidest keinen Schaden'], (n) => (n.shield ? 'Halte den Schild gedrückt. Drückst du ihn erst kurz vor dem Treffer, parierst du und wirfst Geschosse zurück' : 'Halte die Deckung gedrückt. Drückst du sie erst kurz vor dem Treffer, parierst du und erleidest keinen Schaden')],
  revive: [(k, _m, n) => [n.who ? `${n.who} liegt am Boden. Geh hin und halte ` : 'Dein Gefährte liegt am Boden. Geh hin und halte ', k('interact')], (n) => (n.near ? 'Halte unten „Aufrichten“ gedrückt' : n.who ? `${n.who} liegt am Boden. Geh hin und hilf` : 'Dein Gefährte liegt am Boden. Geh hin und hilf')],
  ultimate: [(k) => ['Deine ultimative Fähigkeit ist bereit: ', k('ultimate')], 'Ultimative Fähigkeit bereit: Tippe auf die schwarze Sonne'],
  inventory: [(k) => ['Neue Beute kannst du sofort anlegen: ', k('inventory')], 'Neue Beute kannst du sofort anlegen: Tippe oben rechts auf die Tasche'],
  map: [(k) => [k('map'), ' zeigt die Karte. Dort kannst du einen Ort markieren'], 'Tippe auf die kleine Karte, um sie zu öffnen'],
  target: [(k) => [k('lockTarget'), ' legt dein Ziel fest'], 'Tippe einen Gegner an, um ihn als Ziel festzulegen'],
  mark: [(k) => [k('ping'), ' zeigt den anderen eine Stelle'], (n) => `Halte ${n.side === 'links' ? 'rechts' : 'links'} im Bild auf freien Boden, um eine Stelle zu zeigen`],
};
const blank = (): HintSense => ({ foeNear: false, foeAttacking: false, abilityReady: false, lowLife: false, potions: 0, interact: false, hurt: 0, partnerDown: false, ult: false, items: 0, rooms: 0, kills: 0 });
const needsHelp = (f: HudFrame) => nearestFallen(f.party.filter((m) => !f.mends.helped(m.actor)), f.me.x, f.me.z)?.actor;
export class Hints implements HudPart {
  readonly el = h('div.hint', { role: 'status' }); private guide: HintGuide; private shown: HintId | null = null; private f: HudFrame | null = null; private x0 = 0; private z0 = 0; private potions = 0; private sense = blank(); private known: number; private thing: Interactable | null = null;
  private pending: string[] = []; private off: () => void; private wait = 0;
  /** `hold`: solange jemand spricht, wartet der Hinweis */
  constructor(private ui: Ui, private hold: () => boolean = () => false) { const list = ui.app.settings.seenHints ?? []; this.known = list.length; this.guide = new HintGuide(list); this.off = ui.app.on('paused', (p) => { clearTimeout(this.later); if (p) this.later = window.setTimeout(() => this.save(), 600); }); }
  private later = 0;
  /** Erste Mission: Die Lage entscheidet, wann etwas zu sagen ist (sim/world/prolog); hier fällt nur weg, was es auf diesem Gerät nicht gibt oder längst offen steht. */
  private lesson(f: HudFrame, want: HintId | null): HintId | null {
    const { app, input, panel } = this.ui; if (panel === 'inventory' || panel === 'map') this.opened.add(panel); if (!want || app.settings.hints === false || f.stage || f.me.dead || f.me.downed || this.hold()) return null;
    if (want === 'heavy' && f.touch && app.settings.touch.attackHold === 'repeat') return null; if (want === 'target' && (input.targetLocked || !f.touch)) return null; if ((want === 'inventory' || want === 'map') && this.opened.has(want)) return null; return want;
  }
  private opened = new Set<HintId>();
  /** Gesehenes gebündelt speichern: in Pausen, beim Verlassen und gelegentlich zwischendurch. Nie im selben Bild, in dem ein Fenster aufgeht, und nie mitten im Kampf. */
  private save() { this.pending.push(...this.guide.takeSeen()); if (!this.pending.length) return; const add = this.pending; this.pending = []; this.ui.app.updateSettings((s) => { s.seenHints = [...new Set([...(s.seenHints ?? []), ...add])]; this.known = s.seenHints.length; }, true); }
  refresh() {
    // „Hinweise erneut zeigen“ leert die Liste in den Einstellungen: sofort von vorn beginnen
    const list = this.ui.app.settings.seenHints ?? []; if (list.length < this.known) { this.guide = new HintGuide(list); this.pending = []; this.f = null; this.sense = blank(); this.shown = null; setFlag(this.el, 'on', false); } this.known = list.length;
    if (this.shown) this.paint(this.shown);
  }
  private show(id: HintId | null, f: HudFrame) { if (id !== this.shown) { this.shown = id; f.space.stale = true; if (id) this.paint(id); setFlag(this.el, 'on', !!id); } else if (id && f.touch) this.paint(id); }
  /** Wer liegt und wartet noch auf Hilfe? Nur zu mehreren muss der Hinweis einen Namen nennen. */
  private fallen() { const f = this.f; return f && f.party.length > 1 ? needsHelp(f)?.name ?? '' : ''; }
  private paint(id: HintId) {
    const { ui } = this, k = (a: ActionId) => setKey(h('kbd'), ui, a), pad = ui.input.device === 'gamepad', touch = ui.root.classList.contains('touch'), move = pad ? h('kbd', 'L') : h('span.keys', k('up'), k('left'), k('down'), k('right'));
    const now: Now = { side: ui.app.settings.touch.mirrored ? 'rechts' : 'links', thing: this.thing?.prompt ?? '', hold: (this.thing?.hold ?? 0) > 0, near: !!this.f && !!reviveTarget(this.f), who: this.fallen(), shield: (this.f?.me.setup?.weapon ?? this.f?.me.look?.weapon) === 'sword_shield' }, t = TEXT[id][1], text = typeof t === 'string' ? t : t(now);
    if (touch) { if (this.el.textContent !== text) this.el.replaceChildren(h('span', text)); } else this.el.replaceChildren(h('span', TEXT[id][0](k, move, now)));
  }
  slow(f: HudFrame) {
    const { app, panel } = this.ui, on = app.settings.hints !== false && !this.guide.finished, a = f.me, s = this.sense; if (panel === 'inventory') this.guide.done('inventory'); if (panel === 'map') this.guide.done('map');
    const p = f.s.state.run.prolog; if (p) { const id = this.lesson(f, p.hint as HintId | null); if (f.busy) return; this.f = f; const near = alive(a) ? nearestInteractable(f.s.state.interactables, a.x, a.z) : null; if (near) this.thing = near; if ((id === 'interact' && !near)) return this.show(null, f); return this.show(id, f); }
    if (f.busy) return; if (!this.f) { this.x0 = a.x; this.z0 = a.z; this.potions = a.potions; } this.f = f;
    if (!on || f.stage || a.dead || a.downed || this.hold()) { this.shown = null; setFlag(this.el, 'on', false); return; } if (f.touch && app.settings.touch.attackHold === 'repeat') this.guide.done('heavy'); if (Math.hypot(a.x - this.x0, a.z - this.z0) > 2.5) this.guide.done('move');
    if (a.potions < this.potions) this.guide.done('potion'); this.potions = a.potions; if (a.guarding) this.guide.done('block'); if (f.touch && this.ui.input.targetLocked) this.guide.done('target');
    s.foeNear = s.foeAttacking = false; s.foes = 0; for (const e of f.s.state.actors) { if (e.team !== 'foes' || !alive(e) || e.defId === 'training_dummy') continue; const d = Math.hypot(e.x - a.x, e.z - a.z); if (d < 9) { s.foeNear = true; s.foes++; } if (d < 5 && e.action?.phase === 'windup' && Abilities.find(e.action.id)) s.foeAttacking = true; }
    s.abilityReady = f.kit.abilities.some((id) => { const d = Abilities.find(id); return d && !a.cooldowns[id] && a.energy >= (d.energy ?? 0); }); s.lowLife = alive(a) && a.hp / a.stats.maxHp < 0.45; s.potions = a.potions;
    const near = alive(a) ? nearestInteractable(f.s.state.interactables, a.x, a.z) : null; if (near) this.thing = near; s.interact = !!near && !waitsForPeace(near, f.s.state.actors, f.s.map.rooms); s.touch = f.touch; s.mates = f.party.filter((m) => m.human && m.connected).length; s.pill = f.touch && (!!near || !!reviveTarget(f)); s.partnerDown = !!needsHelp(f); s.ult = a.ult >= 100; s.rooms = f.s.state.run.discovered.length;
    this.show(this.guide.step(0.1, s), f); if ((this.wait += 0.1) > 45 && !s.foeNear) { this.wait = 0; this.save(); }
  }
  event(e: SimEvent, f: HudFrame) {
    const me = f.me.id;
    if (e.type === 'cast' && e.actorId === me && e.phase === 'active') { const slot = Abilities.find(e.ability)?.slot; if (slot === 'light') this.guide.done('attack'); else if (slot === 'heavy') this.guide.done('heavy'); else if (slot === 'active') this.guide.done('abilities'); else if (slot === 'ultimate') this.guide.done('ultimate'); }
    else if (e.type === 'dodge' && e.actorId === me) this.guide.done('dodge'); else if (e.type === 'interact' && e.actorId === me) this.guide.done('interact'); else if (e.type === 'revived' && e.byId === me) this.guide.done('revive'); else if (e.type === 'ping' && e.playerId === me && !this.ui.panel) this.guide.done('mark');
    else if (e.type === 'hit' && e.dstId === me && !e.dot) this.sense.hurt++; else if (e.type === 'pickup' && e.playerId === me && e.kind === 'item') this.sense.items++; else if (e.type === 'death' && e.kind === 'enemy') this.sense.kills++;
  }
  dispose() { clearTimeout(this.later); this.off(); this.save(); }
}

/** Einführungshinweise: eine Zeile, je Gerät mit der wirklichen Taste, einmalig. */
import type { ActionId } from '../../contracts/meta';
import type { SimEvent } from '../../contracts/sim';
import { Abilities } from '../../sim/registry';
import { nearestInteractable } from '../../sim/world/interactables';
import type { Ui } from '../core/ctx';
import { h, setClass, type Child } from '../core/dom';
import { alive, keyFor, type HudFrame, type HudPart } from './frame';
import { HintGuide, type HintId, type HintSense } from './hintlogic';

type Say = (k: (a: ActionId) => Child, moveKeys: Child) => Child[];
/** [Maus/Gamepad, Touch]; SEITE = Hand am Joystick */
const TEXT: Record<HintId, [Say, string]> = {
  move: [(_k, m) => ['Bewege dich mit ', m], 'Ziehe SEITE über den Bildschirm, um dich zu bewegen'],
  attack: [(k) => [k('attack'), ' schlägt zu. Gehalten bleibst du im Fluss'], 'Tippe auf die Waffe, um zuzuschlagen'],
  heavy: [(k) => [k('heavy'), ' holt weit aus und bricht die Haltung'], 'Halte die Waffe gedrückt für einen schweren Schlag'],
  dodge: [(k) => ['Der Boden warnt dich. Weiche mit ', k('dodge'), ' aus'], 'Der Boden warnt dich. Tippe auf Ausweichen'],
  abilities: [(k) => [k('ability1'), k('ability2'), k('ability3'), k('ability4'), ' wirken deine Fähigkeiten'], 'Tippe eine Fähigkeit an oder ziehe sie, um zu zielen'],
  potion: [(k) => ['Du blutest. ', k('potion'), ' trinkt einen Heiltrank'], 'Du blutest. Tippe auf den Heiltrank'],
  interact: [(k) => [k('interact'), ' greift nach dem, was vor dir liegt'], 'Tippe unten auf das Schild, um zu handeln'],
  block: [(k) => [k('guard'), ' blockt. Im letzten Moment wirft es den Schlag zurück'], 'Halte den Schild. Im letzten Moment wirft er den Schlag zurück'],
  revive: [(k) => ['Dein Gefährte ist gefallen. Geh zu ihm und halte ', k('interact')], 'Geh zu deinem Gefährten und halte das Schild unten'],
  ultimate: [(k) => ['Die Eclipse ist bereit: ', k('ultimate')], 'Die Eclipse ist bereit. Tippe auf die schwarze Sonne'],
  inventory: [(k) => ['Neue Beute. ', k('inventory'), ' öffnet dein Gepäck'], 'Neue Beute. Oben rechts öffnest du dein Gepäck'],
  map: [(k) => [k('map'), ' zeigt die Karte. Ein Tipp darauf markiert einen Ort'], 'Tippe auf die kleine Karte, um sie zu öffnen'],
};
const blank = (): HintSense => ({ foeNear: false, foeAttacking: false, abilityReady: false, lowLife: false, potions: 0, interact: false, hurt: 0, partnerDown: false, ult: false, items: 0, rooms: 0, kills: 0 });
export class Hints implements HudPart {
  readonly el = h('div.hint', { role: 'status' }); private guide: HintGuide; private shown: HintId | null = null; private f: HudFrame | null = null; private x0 = 0; private z0 = 0; private potions = 0; private sense = blank(); private known: number;
  private pending: string[] = []; private off: () => void; private wait = 0;
  /** `hold`: solange jemand spricht, wartet der Hinweis */
  constructor(private ui: Ui, private hold: () => boolean = () => false) { const list = ui.app.settings.seenHints ?? []; this.known = list.length; this.guide = new HintGuide(list); this.off = ui.app.on('paused', (p) => { if (p) this.save(); }); }
  /** Gesehenes gebündelt speichern: in Pausen, beim Verlassen und gelegentlich zwischendurch. */
  private save() { this.pending.push(...this.guide.takeSeen()); if (!this.pending.length) return; const add = this.pending; this.pending = []; this.ui.app.updateSettings((s) => { s.seenHints = [...new Set([...(s.seenHints ?? []), ...add])]; }); }
  refresh() {
    // „Hinweise erneut zeigen“ leert die Liste in den Einstellungen: sofort von vorn beginnen
    const list = this.ui.app.settings.seenHints ?? []; if (list.length < this.known) { this.guide = new HintGuide(list); this.pending = []; this.f = null; this.sense = blank(); this.shown = null; setClass(this.el, 'on', false); } this.known = list.length;
    if (this.shown) this.paint(this.shown);
  }
  private paint(id: HintId) {
    const { ui } = this, k = (a: ActionId) => h('kbd', keyFor(ui, a)), pad = ui.input.device === 'gamepad', touch = ui.root.classList.contains('touch'), move = pad ? h('kbd', 'L') : h('span.keys', k('up'), k('left'), k('down'), k('right'));
    this.el.replaceChildren(); this.el.append(h('span', touch ? TEXT[id][1].replace('SEITE', ui.app.settings.touch.mirrored ? 'rechts' : 'links') : TEXT[id][0](k, move)));
  }
  slow(f: HudFrame) {
    const { app, panel } = this.ui, on = app.settings.hints !== false && !this.guide.finished, a = f.me, s = this.sense; if (!this.f) { this.x0 = a.x; this.z0 = a.z; this.potions = a.potions; } this.f = f;
    if (!on || f.stage || this.hold()) { this.shown = null; setClass(this.el, 'on', false); return; } if (f.touch && app.settings.touch.attackHold === 'repeat') this.guide.done('heavy'); if (panel === 'inventory') this.guide.done('inventory'); if (panel === 'map') this.guide.done('map'); if (Math.hypot(a.x - this.x0, a.z - this.z0) > 2.5) this.guide.done('move');
    if (a.potions < this.potions) this.guide.done('potion'); this.potions = a.potions; if (a.guarding) this.guide.done('block');
    s.foeNear = s.foeAttacking = false; for (const e of f.s.state.actors) { if (e.team !== 'foes' || !alive(e) || e.defId === 'training_dummy') continue; const d = Math.hypot(e.x - a.x, e.z - a.z); if (d < 9) s.foeNear = true; if (d < 5 && e.action?.phase === 'windup' && Abilities.find(e.action.id)) s.foeAttacking = true; }
    s.abilityReady = f.kit.abilities.some((id) => { const d = Abilities.find(id); return d && !a.cooldowns[id] && a.energy >= (d.energy ?? 0); }); s.lowLife = alive(a) && a.hp / a.stats.maxHp < 0.45; s.potions = a.potions;
    s.interact = !!nearestInteractable(f.s.state.interactables, a.x, a.z); s.partnerDown = !!f.partner?.downed && !f.partner.dead; s.ult = a.ult >= 100; s.rooms = f.s.state.run.discovered.length;
    const id = this.guide.step(0.1, s); if (id !== this.shown) { this.shown = id; if (id) this.paint(id); setClass(this.el, 'on', !!id); } if ((this.wait += 0.1) > 45) { this.wait = 0; this.save(); }
  }
  event(e: SimEvent, f: HudFrame) {
    const me = f.me.id;
    if (e.type === 'cast' && e.actorId === me && e.phase === 'active') { const slot = Abilities.find(e.ability)?.slot; if (slot === 'light') this.guide.done('attack'); else if (slot === 'heavy') this.guide.done('heavy'); else if (slot === 'active') this.guide.done('abilities'); else if (slot === 'ultimate') this.guide.done('ultimate'); }
    else if (e.type === 'dodge' && e.actorId === me) this.guide.done('dodge'); else if (e.type === 'interact' && e.actorId === me) this.guide.done('interact'); else if (e.type === 'revived' && e.byId === me) this.guide.done('revive');
    else if (e.type === 'hit' && e.dstId === me && !e.dot) this.sense.hurt++; else if (e.type === 'pickup' && e.playerId === me && e.kind === 'item') this.sense.items++; else if (e.type === 'death' && e.kind === 'enemy') this.sense.kills++;
  }
  dispose() { this.off(); this.save(); }
}

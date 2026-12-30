import { placeName } from '../../core/game';
import type { Ctx } from '../../core/module';
import { type Finding, type GuardId, EVERY, GUARDS, Guards, isMissing } from './guards';
import { type Deck } from './deck';

export interface GuardSettings { off: GuardId[]; /** Bildrate, die nicht unterschritten werden soll */ fps: number; /** bei schweren Funden anhalten */ stop: boolean }
const KEY = 'eclipse-editor-waechter';
/** Stellt die Wächter auf, sammelt ihre Funde und reicht schwere an den Recorder weiter. */
export class GuardPost {
  list: Finding[] = []; settings: GuardSettings; readonly changed = new Set<() => void>(); private nr = 0; private guards = new Guards((g, text, where) => this.report(g, text, where)); private slowFor = 0; private began = 0; private worst = 0;
  constructor(readonly ctx: Ctx, readonly deck: Deck) {
    let raw: Partial<GuardSettings> | null = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* Vorgaben */ } this.settings = { off: (raw?.off ?? []).filter((g) => g in GUARDS), fps: raw?.fps ?? 30, stop: !!raw?.stop }; const { game } = ctx;
    game.on('world', () => { this.guards.reset(); this.slowFor = 0; }); game.on('before', () => { this.began = performance.now(); });
    game.on('after', (w) => { const ms = performance.now() - this.began; if (ms > 34 && w.state.tick > 120 && ms > this.worst * 1.2) { this.worst = ms; this.report('step', `Ein Schritt brauchte ${Math.round(ms)} ms`); } if (w.state.tick % EVERY === 0) this.guards.look(w.state, deck.part()); });
    game.on('frame', ({ dt }) => { const k = game.kit!; if (!k.world || k.clock.paused || k.clock.scale !== 1 || k.app.screen !== 'game' || document.hidden || deck.replay || k.world.state.tick < 180 || dt > 1) { this.slowFor = 0; return; } this.slowFor = 1 / Math.max(dt, 1e-3) < this.settings.fps ? this.slowFor + dt : 0; if (this.slowFor > 2) { this.report('slow', `Nur ${Math.round(1 / dt)} Bilder je Sekunde`); this.slowFor = -20; } });
    let last: unknown = null; ctx.logs.on((l) => { if (!l || l === last || !['Spiel', 'Browser'].includes(l.from)) return; last = l; if (isMissing(l.text)) this.report('file', l.text); else if (l.level === 'error') this.report('message', l.text); });
  }
  set(s: Partial<GuardSettings>) { Object.assign(this.settings, s); try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* gilt bis zum Schließen */ } this.tell(); }
  private tell() { for (const f of this.changed) f(); }
  report(guard: GuardId, text: string, where: { actor?: number; x?: number; z?: number } = {}) {
    if (this.settings.off.includes(guard)) return; const kit = this.ctx.game.kit, t = kit?.world?.state.tick ?? null, have = this.list.find((f) => f.guard === guard && f.text === text && f.actor === where.actor); if (have) { have.count++; have.last = t; have.at = Date.now(); Object.assign(have, where); this.tell(); return; }
    this.list.push({ id: ++this.nr, guard, text, t, last: t, count: 1, place: kit ? placeName(kit) : '', at: Date.now(), ...where }); if (this.list.length > 300) this.list.shift();
    const heavy = GUARDS[guard].level === 'error'; if (guard !== 'message' && guard !== 'file') { this.deck.mark({ why: 'guard', text: `Wächter: ${text}` }, heavy && this.deck.settings.auto); this.ctx.log(heavy ? 'error' : 'warn', `Wächter: ${text}`); } if (heavy && this.settings.stop && kit && !this.deck.replay) kit.clock.paused = true; this.tell();
  }
  clear() { this.list = []; this.worst = 0; this.tell(); }
  /** Rückt die Stelle ins Bild und wählt die Figur. */
  visit(f: Finding) { const kit = this.ctx.game.need(); if (f.actor !== undefined && kit.world?.actor(f.actor)) { this.ctx.game.mode = 'edit'; this.ctx.selection.set(`actor:${f.actor}`); void this.ctx.commands.run('view.focus'); return; } if (f.x !== undefined && Number.isFinite(f.x)) { this.ctx.game.mode = 'edit'; kit.view.focus(f.x, 1, f.z!, 3); } }
}

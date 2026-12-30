import type { PanelView } from '../core/module';
import type { Ctx } from '../core/module';
import { placeName } from '../core/game';
import { prefs } from '../core/prefs';
import type { Kit, Start } from '../game/kit';
import type { ViewPointer, ViewTool } from '../game/view';
import { button, clear, h, iconButton } from '../ui/dom';
import { numberInput, selectInput } from '../ui/controls';

/** Bildgrößen zum Prüfen der Oberfläche; `null` = so groß wie das Fenster */
/** Schmaler und hochkant hielte das Spiel an und bäte, das Fenster breiter zu ziehen. Der Editor verkleinert dann lieber das Bild. */ const NARROW = 500;
export const SIZES: Record<string, { label: string; w: number; h: number } | null> = { frei: null, iphone: { label: 'iPhone 15 Pro quer', w: 852, h: 393 }, ipad: { label: 'iPad quer', w: 1180, h: 820 }, small: { label: 'Kleines Telefon quer', w: 667, h: 375 }, large: { label: 'Großes Telefon quer', w: 932, h: 430 }, tall: { label: 'Telefon hochkant', w: 393, h: 852 }, laptopS: { label: '1366 × 768', w: 1366, h: 768 }, laptop: { label: '1440 × 900', w: 1440, h: 900 }, hd: { label: '1920 × 1080', w: 1920, h: 1080 }, wide: { label: '2560 × 1080', w: 2560, h: 1080 } };

/** Mit Alt gezogen: so viel des Mauswegs zählt */ const FINE = 0.1; /** Bildpunkte, ab denen aus einem Klick ein Zug wird */ const SLACK = 4;
/** Bild des laufenden Spiels. Der Rahmen liegt fest über seinem Platz im Fenster, denn beim Umhängen lüde der Browser ihn neu. */
export class Viewport {
  size = 'frei'; readonly stage: HTMLElement; private place: HTMLElement | null = null; private held: { tool: ViewTool | null; button: number; x: number; y: number; moved: boolean; /** Zeiger, wie ihn das Werkzeug sieht: beginnt genau am Griff und läuft mit Alt zehnmal feiner */ at: { x: number; y: number }; keys: Set<string> } = { tool: null, button: -1, x: 0, y: 0, moved: false, at: { x: 0, y: 0 }, keys: new Set() }; private zoom = 1; private wasFree = false;
  /** Kontextmenü an einer Stelle im Bild, setzt der Szenen-Editor */ onMenu: ((e: { x: number; y: number; ref: string | null; ground: { x: number; z: number } | null }) => void) | null = null;
  /** Objekt, das ein Treffer im Bild meint; setzt der Szenen-Editor */ stands: (ref: string) => string = (ref) => ref;
  constructor(private ctx: Ctx) {
    const { game } = ctx; this.stage = h('div.ed-stage', game.frame); document.body.append(this.stage); game.bus.on('ready', (k) => this.wire(k)); ctx.dock.changed.add(() => this.dress()); game.on('frame', ({ dt }) => this.fly(dt)); addEventListener('blur', () => this.held.keys.clear());
    // Auf einer anderen Karte stünde die freie Kamera irgendwo im Fels: Sie beginnt dort neu beim Helden. Dieselbe Szene von vorn lässt sie stehen.
    let place = '', renew = 0; game.on('world', (w) => { const { regionId = '', seed = 0 } = w?.state.spec ?? {}, now = w ? `${regionId}#${seed}` : place, v = game.kit?.view; if (now !== place && v?.free) { v.free = false; renew = 2; } place = now; });
    game.on('frame', () => { if (!renew || --renew) return; const v = game.kit?.view; if (v && !v.free && game.mode === 'edit') v.takeOver(); });
    // Spielen zeigt das Spiel, wie es der Spieler sieht; zurück im Editor steht die freie Kamera wieder, wo sie war. F8 löst sie auch beim Spielen.
    game.bus.on('mode', (m) => { /* mitten im Ziehen gewechselt: Das Loslassen käme nie an */ this.held.tool?.cancel?.(); this.held.tool = null; this.held.button = -1; this.held.keys.clear(); const v = game.kit?.view; if (!v) return; if (m === 'play') { this.wasFree = v.free; v.free = false; } else if (this.wasFree) { this.wasFree = false; v.free = true; } });
  }
  mount(host: HTMLElement, view: PanelView) {
    const bar = h('div.ed-viewbar'), place = h('div.ed-place'); host.append(bar, place); this.place = place; this.bar(bar, view); view.onVisible((on) => { this.show(on); this.fit(); }); view.onResize(() => this.fit()); const again = () => this.fit(); this.ctx.dock.changed.add(again); view.tidy.add(() => { this.ctx.dock.changed.delete(again); this.show(false); this.place = null; });
  }
  /** Verdeckt heißt durchsichtig, nicht `visibility: hidden`: Sonst hielte der Browser das Spiel an, und eine Szene, die hinter einem anderen Reiter startet, würde nie fertig. */
  private show(on: boolean) { const s = this.stage; s.style.visibility = 'visible'; s.style.opacity = on ? '1' : '0'; s.style.pointerEvents = on ? '' : 'none'; s.inert = !on; s.classList.toggle('away', !on); }
  /** Holt das Bild nach vorn, wenn es verdeckt ist, etwa hinter der Startseite. Das Fenster `from`, in dem gerade gearbeitet wird, bleibt dabei sichtbar; ist es groß gestellt oder teilt es sich den Platz mit dem Bild, geht es vor. */
  reveal(from: string) { const { dock } = this.ctx, seen = (id: string) => !!document.querySelector(`[data-panel="${id}"]`)?.isConnected; if (dock.big || seen('viewport')) return; const was = seen(from); dock.open('viewport'); if (was && !seen(from)) dock.open(from); }
  /** Legt den Rahmen genau über seinen Platz und verkleinert feste Bildgrößen auf das, was hineinpasst. */
  fit() {
    const p = this.place; if (!p?.isConnected) return; const own = p.getBoundingClientRect(), seen = p.closest('.ed-body')?.getBoundingClientRect() ?? own, /* nie über das Nachbarfenster hinaus */ r = { left: own.left, top: own.top, width: Math.max(0, Math.min(own.right, seen.right) - own.left), height: Math.max(0, Math.min(own.bottom, seen.bottom) - own.top) }, s = SIZES[this.size] ?? null, slim = !s && r.width > 0 && r.width < NARROW && r.height > r.width ? r.width / NARROW : 1, w = s?.w ?? Math.max(1, Math.round(r.width / slim)), hh = s?.h ?? Math.max(1, Math.round(r.height / slim)); this.zoom = s ? Math.min(1, r.width / w, r.height / hh) : slim; const f = this.ctx.game.frame.style;
    Object.assign(this.stage.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, zIndex: this.ctx.dock.floating('viewport') ? '30' : '1' }); f.width = `${w}px`; f.height = `${hh}px`; f.transform = `translate(${Math.max(0, (r.width - w * this.zoom) / 2)}px, ${Math.max(0, (r.height - hh * this.zoom) / 2)}px) scale(${this.zoom})`;
  }

  private bar(el: HTMLElement, view: PanelView) {
    const { game, commands } = this.ctx, run = (id: string, ...a: unknown[]) => commands.run(id, ...a).catch((e) => this.ctx.log('error', e.message)); let drawn = '';
    const scale = numberInput({ get: () => game.kit?.clock.scale ?? 1, set: (v) => void run('game.setTimeScale', v), min: 0, max: 8, step: 0.1, unit: '×', label: 'Zeitfaktor' }), size = selectInput(Object.entries(SIZES).map(([value, s]) => ({ value, label: s?.label ?? 'Fenstergröße' })), () => this.size, (v) => { this.size = v; this.fit(); }, 'Bildgröße'), clockText = h('span.ed-dim.ed-clock');
    const draw = () => {
      const k = game.kit, w = k?.world, key = [game.mode, k?.clock.paused, k?.view.free, !!w, this.ui, this.size].join(); clockText.textContent = !k ? 'lädt …' : w ? `${placeName(k)} · Schritt ${w.state.tick}` : 'keine Szene'; if (key === drawn) return; drawn = key;
      const mode = (id: 'play' | 'edit', sign: string, label: string, title: string) => { const b = iconButton(sign, title, () => run(`view.${id}`), { active: game.mode === id }); b.append(h('span', label)); return b; };
      clear(el, h('div.ed-seg.ed-mode', mode('play', 'gameplay', 'Spielen', 'Spielen: Maus und Tasten steuern das Spiel (F5)'), mode('edit', 'select', 'Bearbeiten', 'Bearbeiten: Maus und Tasten steuern den Editor (F5)')),
        w ? iconButton('open', 'Szene starten … (Strg+Umschalt+O)', () => run('scene.choose')) : button('Szene starten …', () => run('scene.choose'), { icon: 'open', primary: true, title: 'Gebiet, Auftrag und Schwierigkeit wählen (Strg+Umschalt+O)' }), iconButton('reload', 'Szene neu starten (Strg+R)', () => run('scene.restart'), { disabled: !w }),
        h('div.ed-seg', iconButton(k?.clock.paused ? 'play' : 'pause', k?.clock.paused ? 'Weiterlaufen lassen (F6)' : 'Anhalten (F6)', () => run('game.togglePause'), { active: !!k?.clock.paused }), iconButton('step', 'Einzelschritt, 1/60 Sekunde (F7)', () => run('game.step'))), h('label.ed-inline', 'Zeit', scale.el),
        h('div.ed-seg', iconButton('camera', 'Freie Kamera (F8)', () => run('view.toggleFree'), { active: !!k?.view.free }), iconButton('focus', 'Auswahl ins Bild rücken (F)', () => run('view.focus')), iconButton(this.ui ? 'eye' : 'eyeoff', 'Spielanzeige: Balken, Karte, Hinweise (F9). Gemerkt für Bearbeiten und Spielen getrennt', () => run('view.toggleUi'), { active: this.ui })), size.el, h('span.ed-grow'), clockText); scale.refresh(); size.refresh();
    };
    draw(); const t = setInterval(() => { if (view.visible) draw(); }, 200); view.tidy.add(() => clearInterval(t)); view.tidy.add(game.bus.on('mode', draw));
  }
  /** Ist die Spielanzeige zu sehen? Gemerkt je Betrieb: beim Bearbeiten erst einmal aus, beim Spielen an. Das Fenster „Oberfläche“ zeigt sie immer. */
  get ui(): boolean { return this.forced || (this.ctx.game.mode === 'play' ? prefs.now.uiPlay : prefs.now.uiEdit); } private get forced() { return !!document.querySelector('[data-panel=interface]')?.isConnected; }
  toggleUi() { const { game, dialogs } = this.ctx; if (this.forced) { dialogs.toast('Solange das Fenster „Oberfläche“ offen ist, bleibt die Anzeige zu sehen.'); return; } prefs.set(game.mode === 'play' ? { uiPlay: !this.ui } : { uiEdit: !this.ui }); this.dress(); }
  private dress() { const c = this.ctx.game.frame.contentDocument?.documentElement.classList; if (!c) return; c.toggle('no-ui', !prefs.now.uiEdit); c.toggle('no-ui-play', !prefs.now.uiPlay); c.toggle('with-ui', this.forced); }

  // ---- Zeiger und Tasten im Bearbeiten-Betrieb
  private wire(k: Kit) { k.gate.edit = (e) => this.event(k, e); k.gate.keys = (e) => this.ctx.keys.handle(e); this.fit(); this.dress(); }
  private pointer(k: Kit, e: PointerEvent): ViewPointer { return { x: e.clientX, y: e.clientY, button: e.button, buttons: e.buttons, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey, ray: k.view.rayAt(e.clientX, e.clientY).clone(), ground: k.view.groundAt(e.clientX, e.clientY) }; }
  private seen(k: Kit, p: ViewPointer): ViewPointer { const { x, y } = this.held.at; return { ...p, x, y, ray: k.view.rayAt(x, y).clone(), ground: k.view.groundAt(x, y) }; }
  private event(k: Kit, e: Event) {
    const d = this.held, v = k.view; if (e instanceof (k.window.KeyboardEvent as typeof KeyboardEvent)) { if (e.type === 'keydown') { if (d.button === 2 && /^Key[WASDQE]$/.test(e.code)) { d.keys.add(e.code); return; } if (e.key === 'Escape' && d.tool) { d.tool.cancel?.(); d.tool = null; return; } this.ctx.keys.handle(e); } else d.keys.delete(e.code); return; }
    if (e.type === 'wheel') { const w = e as WheelEvent; if (!v.free) v.takeOver(); const far = Math.max(1, Math.abs(v.pose.y) / Math.max(0.2, Math.sin(Math.max(0.2, v.pose.pitch)))); v.move(0, 0, -Math.sign(w.deltaY) * Math.min(12, far * 0.12)); return; }
    const p = this.pointer(k, e as PointerEvent);
    if (e.type === 'pointerdown') {
      k.window.focus(); document.querySelectorAll('.ed-menu').forEach((m) => m.remove()); if (d.button >= 0) return; Object.assign(d, { button: p.button, x: p.x, y: p.y, moved: false, tool: null, at: { x: p.x, y: p.y } }); try { (e.target as Element).setPointerCapture?.((e as PointerEvent).pointerId); } catch { /* Zeiger schon fort */ }
      if (p.button === 0 && !p.alt) d.tool = v.tools.find((t) => t.down(p)) ?? null; return;
    }
    if (e.type === 'pointermove') {
      if (d.button < 0) { for (const t of v.tools) t.move?.(p, false); return; } let dx = p.x - d.x, dy = p.y - d.y; if (!d.moved) { const way = Math.hypot(dx, dy); if (way < SLACK) return; d.moved = true; if (d.tool) { /* Nur die Schwelle fällt weg, nicht der ganze erste Schritt: Bei schneller Maus ist der groß */ const k = (way - SLACK) / way; dx *= k; dy *= k; } } if (d.tool) { const s = p.alt ? FINE : 1; d.x = p.x; d.y = p.y; d.at.x += dx * s; d.at.y += dy * s; d.tool.move?.(this.seen(k, p), true); return; }
      d.x = p.x; d.y = p.y; const pan = d.button === 1 || (d.button === 0 && p.alt && p.shift), orbit = d.button === 0 && p.alt; if (d.button === 0 && !p.alt) return; if (!v.free) v.takeOver(); if (pan) { const s = Math.max(0.004, Math.abs(v.pose.y) * 0.0016); v.move(-dx * s, dy * s, 0); } else if (orbit) { const c = this.center(k); v.orbit(c, -dx * 0.006, dy * 0.006); } else v.look(-dx * 0.0035, dy * 0.0035); return;
    }
    if (e.type === 'pointerup' || e.type === 'pointercancel') {
      if (p.button !== d.button && e.type === 'pointerup') return; const { tool, moved, button } = d; d.button = -1; d.tool = null; d.keys.clear(); if (tool) { if (e.type === 'pointerup') tool.up?.(this.seen(k, p)); else tool.cancel?.(); return; } if (moved || e.type === 'pointercancel') return;
      const got = button === 0 || button === 2 ? v.pick(p.x, p.y) : null, hit = got && { ref: this.stands(got.ref) }, sel = this.ctx.selection; if (button === 0) { if (p.shift || p.ctrl) { if (hit) sel.toggle(hit.ref); } else sel.set(hit?.ref ?? null); } else if (button === 2) { if (hit && !sel.has(hit.ref)) sel.set(hit.ref); const r = this.ctx.game.frame.getBoundingClientRect(); this.onMenu?.({ x: r.left + p.x * this.zoom, y: r.top + p.y * this.zoom, ref: hit?.ref ?? null, ground: p.ground }); }
    }
  }
  /** Mitte der Auswahl, sonst die Stelle am Boden in der Bildmitte */
  private center(k: Kit) { const ref = this.ctx.selection.main, b = ref ? this.ctx.scene.source(ref)?.bounds?.(ref) : null; if (b) return b.center; const s = k.view.size, g = k.view.groundAt(s.w / 2, s.h / 2); return g ? { x: g.x, y: 0, z: g.z } : { x: k.view.pose.x, y: 0, z: k.view.pose.z }; }
  /** Fliegen mit WASD und QE, solange die rechte Taste gehalten wird */
  private fly(dt: number) { const { keys, button } = this.held, k = this.ctx.game.kit; if (!k || button !== 2 || !keys.size) return; const s = 14 * dt, on = (c: string) => (keys.has(c) ? 1 : 0); this.held.moved = true; if (!k.view.free) k.view.takeOver(); k.view.move((on('KeyD') - on('KeyA')) * s, (on('KeyE') - on('KeyQ')) * s, (on('KeyW') - on('KeyS')) * s); }

  /** Rückt die Auswahl ins Bild. */
  focus() { const { selection, scene, game } = this.ctx, k = game.need(); for (const ref of [...selection.all].reverse()) { const b = scene.source(ref)?.bounds?.(ref); if (b) { k.view.focus(b.center.x, b.center.y, b.center.z, b.radius); return; } } const p = k.world?.actor(k.session!.localId); if (p) k.view.focus(p.x, 1, p.z, 4); }
}
export type { Start };

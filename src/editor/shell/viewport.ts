import type { PanelView } from '../core/module';
import type { Ctx } from '../core/module';
import { placeName } from '../core/game';
import { beyond } from '../core/flight';
import { prefs } from '../core/prefs';
import type { Kit, Start } from '../game/kit';
import type { ViewPointer, ViewTool } from '../game/view';
import { chordText } from '../core/keys';
import { button, clear, h, iconButton } from '../ui/dom';
import { numberInput, selectInput } from '../ui/controls';
import type { MenuItem } from '../ui/menu';
import { GameEye } from './navigate/gameeye';
import { type Navigator, navigation } from './navigate';
import { gripStrip, rulesOf } from './navigate/strip';
import { navSettings } from './navigate/bar';

/** Bildgrößen zum Prüfen der Oberfläche; `null` = so groß wie das Fenster */
/** Schmaler und hochkant hielte das Spiel an und bäte, das Fenster breiter zu ziehen. Der Editor verkleinert dann lieber das Bild. */ const NARROW = 500;
export const SIZES: Record<string, { label: string; w: number; h: number } | null> = { frei: null, iphone: { label: 'iPhone 15 Pro quer', w: 852, h: 393 }, ipad: { label: 'iPad quer', w: 1180, h: 820 }, small: { label: 'Kleines Telefon quer', w: 667, h: 375 }, large: { label: 'Großes Telefon quer', w: 932, h: 430 }, tall: { label: 'Telefon hochkant', w: 393, h: 852 }, laptopS: { label: '1366 × 768', w: 1366, h: 768 }, laptop: { label: '1440 × 900', w: 1440, h: 900 }, hd: { label: '1920 × 1080', w: 1920, h: 1080 }, wide: { label: '2560 × 1080', w: 2560, h: 1080 } };

/** Mit Alt gezogen: so viel des Mauswegs zählt */ const FINE = 0.1; /** Bildpunkte, ab denen aus einem Klick ein Zug wird */ const SLACK = 4;
/** Bild des laufenden Spiels. Der Rahmen liegt fest über seinem Platz im Fenster, denn beim Umhängen lüde der Browser ihn neu. */
export class Viewport {
  /** Führung der Kamera, gleich ob Szene, Bühne oder Film im Bild steht */ readonly nav: Navigator; /** Menü „Mehr“ der Kameraleiste */ readonly menu: () => MenuItem[]; private hush: () => void; private strip: { el: HTMLElement; draw(): void };
  /** Leertaste im Bild: gehalten und gezogen schiebt sie; nur getippt gilt sie wie sonst */ private space: { e: KeyboardEvent; used: boolean } | null = null;
  size = 'frei'; readonly stage: HTMLElement; private place: HTMLElement | null = null; private held: { tool: ViewTool | null; button: number; /** Dieses Ziehen verschiebt oder dreht das Bild */ pan: boolean; turn: boolean; last: ViewPointer | null; x: number; y: number; moved: boolean; /** Zeiger, wie ihn das Werkzeug sieht: beginnt genau am Griff und läuft mit Alt zehnmal feiner */ at: { x: number; y: number }; keys: Set<string> } = { tool: null, button: -1, pan: false, turn: false, last: null, x: 0, y: 0, moved: false, at: { x: 0, y: 0 }, keys: new Set() }; private zoom = 1; private wasFree = false;
  /** Kontextmenü an einer Stelle im Bild, setzt der Szenen-Editor */ onMenu: ((e: { x: number; y: number; ref: string | null; ground: { x: number; z: number } | null }) => void) | null = null;
  /** Objekt, das ein Treffer im Bild meint; setzt der Szenen-Editor */ stands: (ref: string) => string = (ref) => ref;
  constructor(private ctx: Ctx) {
    const { game } = ctx; this.stage = h('div.ed-stage', game.frame); document.body.append(this.stage);
    const eye = new GameEye(ctx, () => this.focus()), layer = navigation(this.stage, eye, { key: (id) => { const c = ctx.commands.get(id), k = c && ctx.keys.of(c); return k ? chordText(k) : 'ohne Taste'; }, ask: (value) => ctx.dialogs.prompt({ title: 'Ansicht merken', label: 'Name', value, ok: 'Merken' }), settings: () => void this.settings() }); this.nav = layer.nav; this.menu = layer.menu; this.hush = layer.hush;
    this.strip = gripStrip(() => { const k = game.kit; return k && game.mode === 'edit' ? k.view.grip : null; }, async (title, value) => { const t = await ctx.dialogs.prompt({ title, label: 'Wert', value: String(value).replace('.', ','), ok: 'Setzen' }), v = t ? Number(t.replace(',', '.')) : NaN; return Number.isFinite(v) ? v : null; }); this.stage.append(this.strip.el);
    game.on('frame', () => { eye.sync(); const bar = game.mode === 'edit' && !!game.kit && prefs.now.nav.bar; /* Wer die Oberfläche bearbeitet, muss an alles heran: Würfel und Leiste lägen über Karte und Fähigkeiten */ layer.show(bar && eye.ready && this.stage.dataset.uiedit !== 'on'); layer.draw(); if (!bar) this.nav.frame(); this.strip.draw(); });
    // Ein Film, der läuft, soll zu sehen sein: Die Leiste wartet, bis man sie sucht oder die Kamera selbst führt.
    game.on('frame', () => { const f = game.kit?.part<{ id: string | null; playing: boolean; free: boolean } | null>('cutscene'), film = !!f?.id && !f.free, c = this.stage.classList; c.toggle('film', !!f?.id); c.toggle('film-runs', film && f!.playing); c.toggle('film-shows', film && !f!.playing); /* Beim Ziehen tritt alles zurück, was über dem Bild liegt */ c.toggle('pulling', !!this.held.tool && this.held.moved && !this.held.tool.exact); });
    /* In Safari nimmt ein Klick auf einen Knopf dem Spielbild den Fokus nicht ab: Die nächste Taste ginge dorthin statt in das Fenster, in das man geklickt hat. */ addEventListener('mousedown', () => { if (document.activeElement === game.frame) { game.frame.blur(); window.focus(); } }, true);
    /* Ebenso bliebe der Cursor beim Ziehen im Suchfeld stehen, und ⌘Z nähme danach den Suchtext zurück statt das Abgelegte. */ addEventListener('dragstart', (e) => { const f = document.activeElement; if (f instanceof HTMLElement && f.matches('input, textarea') && !f.contains(e.target as Node)) f.blur(); }, true);
    addEventListener('keydown', (e) => this.hold(e), true); addEventListener('keyup', (e) => { if (e.code === 'Space' && this.space) { e.preventDefault(); this.let(); } }, true); game.bus.on('ready', (k) => this.wire(k)); ctx.dock.changed.add(() => this.dress()); game.on('frame', ({ dt }) => this.fly(dt)); addEventListener('blur', () => { this.held.keys.clear(); if (!game.frame.contentDocument?.hasFocus()) this.space = null; });
    // Auf einer anderen Karte stünde die freie Kamera irgendwo im Fels: Sie beginnt dort neu beim Helden. Dieselbe Szene von vorn lässt sie stehen.
    let place = '', renew = 0; game.on('world', (w) => { const { regionId = '', seed = 0 } = w?.state.spec ?? {}, now = w ? `${regionId}#${seed}` : place, v = game.kit?.view; if (now !== place && v?.free) { v.free = false; renew = 2; } if (now !== place && v) v.past.length = 0; place = now; });
    game.on('frame', () => { if (!renew || --renew) return; const v = game.kit?.view; if (v && !v.free && game.mode === 'edit') v.takeOver(); });
    // Spielen zeigt das Spiel, wie es der Spieler sieht; zurück im Editor steht die freie Kamera wieder, wo sie war. F8 löst sie auch beim Spielen.
    game.bus.on('mode', (m) => { /* mitten im Ziehen gewechselt: Das Loslassen käme nie an */ this.held.tool?.cancel?.(); this.held.tool = null; this.held.button = -1; this.held.keys.clear(); this.space = null; this.nav.land(); const v = game.kit?.view; if (!v) return; if (m === 'play') { this.wasFree = v.free; v.free = false; } else if (this.wasFree) { this.wasFree = false; v.free = true; } });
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
    Object.assign(this.stage.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, zIndex: this.ctx.dock.floating('viewport') ? '30' : '1' }); f.width = `${w}px`; f.height = `${hh}px`; f.transform = `translate(${Math.max(0, (r.width - w * this.zoom) / 2)}px, ${Math.max(0, (r.height - hh * this.zoom) / 2)}px) scale(${this.zoom})`; const v = this.ctx.game.kit?.view; if (v) v.unit = 1 / Math.max(0.1, this.zoom);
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
  private wire(k: Kit) { k.gate.edit = (e) => this.event(k, e); k.gate.keys = (e) => this.ctx.keys.handle(e); k.view.rules = rulesOf; /* Das Spiel hält Klicks fest, und der Browser gäbe ihm nach einem Ausflug in ein anderes Fenster die Tasten nicht zurück */ k.window.addEventListener('pointerdown', () => k.window.focus(), true); this.fit(); this.dress(); }
  private pointer(k: Kit, e: PointerEvent): ViewPointer { return { x: e.clientX, y: e.clientY, button: e.button, buttons: e.buttons, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey, ray: k.view.rayAt(e.clientX, e.clientY).clone(), ground: k.view.groundAt(e.clientX, e.clientY) }; }
  private seen(k: Kit, p: ViewPointer): ViewPointer { const { x, y } = this.held.at; return { ...p, x, y, raw: { x: p.x, y: p.y }, ray: k.view.rayAt(x, y).clone(), ground: k.view.groundAt(x, y) }; }
  private event(k: Kit, e: Event) {
    if (e instanceof (k.window.KeyboardEvent as typeof KeyboardEvent)) return this.typed(k, e);
    if (e.type === 'wheel') { const w = e as WheelEvent; /* mitten im Ziehen bliebe das Gewählte nicht unter der Maus */ if (!this.held.tool) this.nav.roll(w, w.clientX, w.clientY); return; }
    if (e.type.startsWith('gesture')) { const g = e as Event & { scale: number; clientX: number; clientY: number }; if (!this.held.tool) this.nav.gesture(e.type, g.scale, g.clientX, g.clientY); return; }
    const p = this.pointer(k, e as PointerEvent); if (e.type === 'pointerdown') this.press(k, e as PointerEvent, p); else if (e.type === 'pointermove') this.moved(k, p); else if (e.type === 'pointerup' || e.type === 'pointercancel') this.lift(k, e.type, p);
  }
  private typed(k: Kit, e: KeyboardEvent) {
    const d = this.held; if (e.type !== 'keydown') { d.keys.delete(e.code); if (e.code === 'Space' && this.space) this.let(); return; }
    if (d.button === 2 && /^Key[WASDQE]$/.test(e.code)) { d.keys.add(e.code); return; } if (e.key === 'Escape' && d.tool) { d.tool.cancel?.(); d.tool = null; return; }
    if (d.tool && d.button === 0) { /* Zahl beim Ziehen: setzt den genauen Wert, die Eingabetaste übernimmt ihn */ const got = k.view.grip?.key(e); if (got) { e.preventDefault(); e.stopPropagation(); if (got === 'done') { const t = d.tool; d.tool = null; d.moved = true; t.up?.(this.seen(k, d.last ?? { x: d.x, y: d.y, button: 0, buttons: 1, shift: false, ctrl: false, alt: false, ray: k.view.rayAt(d.x, d.y).clone(), ground: null })); } return; } }
    if (this.hold(e)) return; this.ctx.keys.handle(e);
  }
  /** Leertaste über dem Bild: erst abwarten, ob gezogen wird */
  private hold(e: KeyboardEvent): boolean {
    const { game } = this.ctx; if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !game.kit || game.mode !== 'edit' || this.held.tool) return false; const outside = e.view === window; if (outside && (!this.stage.matches(':hover') || (e.target as Element | null)?.closest?.('input, textarea, select, button, a, [contenteditable=true], [role=tab], dialog'))) return false;
    e.preventDefault(); if (outside) e.stopImmediatePropagation(); if (!this.space && !e.repeat) { this.space = { e, used: false }; this.cursor('grab'); } return true;
  }
  private let() { const s = this.space; this.space = null; this.cursor(''); if (s && !s.used) this.ctx.keys.handle(s.e); }
  private cursor(c: string) { const d = this.ctx.game.frame.contentDocument?.documentElement; if (d) d.style.cursor = c; }

  private press(k: Kit, e: PointerEvent, p: ViewPointer) {
    const d = this.held; k.window.focus(); this.hush(); document.querySelectorAll('.ed-menu').forEach((m) => m.remove()); if (d.button >= 0) return; Object.assign(d, { button: p.button, x: p.x, y: p.y, moved: false, tool: null, last: p, at: { x: p.x, y: p.y } }); try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch { /* Zeiger schon fort */ }
    d.pan = p.button === 1 || (p.button === 0 && (!!this.space || (p.alt && p.shift))); d.turn = p.button === 0 && p.alt && !d.pan; if (d.pan) this.cursor('grabbing'); if (this.space && p.button === 0) this.space.used = true; if (p.button === 0 && !d.pan && !d.turn) d.tool = k.view.tools.find((t) => t.down(p)) ?? null;
  }
  private moved(k: Kit, p: ViewPointer) {
    const d = this.held, v = k.view; if (d.button < 0) { if (this.space) return; for (const t of v.tools) t.move?.(p, false); return; } let dx = p.x - d.x, dy = p.y - d.y; d.last = p;
    /* Erst ab vier sichtbaren Punkten ist es ein Ziehen. Nur diese Schwelle fällt weg, nicht der ganze erste Schritt: Bei schneller Maus ist der groß. */ if (!d.moved) { const over = beyond(dx, dy, SLACK * v.unit); if (!over) return; d.moved = true; [dx, dy] = over; } d.x = p.x; d.y = p.y;
    if (d.tool) { if (d.tool.exact) Object.assign(d.at, { x: p.x, y: p.y }); else { const s = (p.alt ? FINE : 1) * prefs.now.nav.pull; d.at.x += dx * s; d.at.y += dy * s; } d.tool.move?.(this.seen(k, p), true); return; }
    if (d.pan) this.nav.pan(dx, dy); else if (d.turn) this.nav.turn(dx, dy); else if (d.button === 2) this.nav.look(dx, dy);
  }
  private lift(k: Kit, type: string, p: ViewPointer) {
    const d = this.held, v = k.view; if (p.button !== d.button && type === 'pointerup') return; const { tool, moved, button, pan } = d; d.button = -1; d.tool = null; d.keys.clear(); if (pan) this.cursor(this.space ? 'grab' : ''); if (tool) { if (type === 'pointerup') tool.up?.(this.seen(k, p)); else tool.cancel?.(); return; } if (moved || pan || type === 'pointercancel') return;
    const got = button === 0 || button === 2 ? v.pick(p.x, p.y) : null, hit = got && { ref: this.stands(got.ref) }, sel = this.ctx.selection; if (button === 0) { if (p.shift || p.ctrl) { if (hit) sel.toggle(hit.ref); } else sel.set(hit?.ref ?? null); } else if (button === 2) { if (hit && !sel.has(hit.ref)) sel.set(hit.ref); const r = this.ctx.game.frame.getBoundingClientRect(); this.onMenu?.({ x: r.left + p.x * this.zoom, y: r.top + p.y * this.zoom, ref: hit?.ref ?? null, ground: p.ground }); }
  }
  /** Fliegen mit WASD und QE, solange die rechte Taste gehalten wird */
  private fly(dt: number) { const { keys, button } = this.held; if (!this.ctx.game.kit || button !== 2 || !keys.size) return; const on = (c: string) => (keys.has(c) ? 1 : 0); this.held.moved = true; this.nav.fly(on('KeyD') - on('KeyA'), on('KeyE') - on('KeyQ'), on('KeyW') - on('KeyS'), dt); }
  /** Pfeiltasten im Bild: Ist ein Anfasser zu sehen, bewegen sie das Gewählte, sonst das Bild. Die Szene hat dafür eigene Befehle. */
  arrow(right: number, up: number, fine: boolean) { const g = this.ctx.game.kit?.view.grip; if (g?.nudge) { g.nudge(right, up, fine); return; } const px = fine ? 12 : 48; this.nav.pan(-right * px, up * px); }
  /** Gehören die Pfeiltasten gerade dem Bild? Nur wenn es den Fokus hat und kein Objekt der Szene gewählt ist. */
  get arrows(): boolean { const { game } = this.ctx, at = document.activeElement; if (!game.kit || game.mode !== 'edit' || !this.nav.eye.ready || (at !== game.frame && at !== document.body)) return false; const { view } = game.kit; return !!view.hub || view.scope.startsWith('film') || !this.ctx.commands.get('object.stepLeft')?.when?.(); }
  settings() { return this.ctx.dialogs.show('Kamera und Anfasser', (close) => [h('div.pj-form', ...navSettings()), h('div.ed-row.end', button('Schließen', close))]); }

  /** Rückt die Auswahl ins Bild. */
  focus() { const { selection, scene, game } = this.ctx, k = game.need(); for (const ref of [...selection.all].reverse()) { const b = scene.source(ref)?.bounds?.(ref); if (b) { k.view.focus(b.center.x, b.center.y, b.center.z, b.radius); return; } } const p = k.world?.actor(k.session!.localId); if (p) k.view.focus(p.x, 1, p.z, 4); }
}
export type { Start };

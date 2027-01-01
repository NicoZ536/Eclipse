import { toastMs } from './core/format';
import { onlyUnderway } from './core/party';
import { remOf } from './core/rem';
import { findSpot, isFree, readScene, type Shape } from './core/spot';
import { baseSteps } from './hud/minimap';
import { viewH } from '../input/viewport';
import { followNews } from './panels/news';
import { followInstall } from './panels/install';
import type { AppApi, AudioApi, GameSession, InputApi, RenderApi, ScreenId, UiAction, UiSound } from '../contracts/app';
import type { ActionResult, MetaAction } from '../contracts/meta';
import type { ConfirmSpec, PanelName, Tone, Ui, View } from './core/ctx';
import { h } from './core/dom';
import { bestNews } from './core/finds';
import { fetchShapes } from './icons/outline';
import { warmWares } from './panels/wares';
import { readyStill } from './panels/hero/still';
import { btn } from './core/widgets';
import { initialFocus, installFocusNav, markFocus, restoreFocus, topLayer, type FocusMark } from './core/focusnav';
import { PressGuard } from './core/guard';
import { ScrollEdges } from './core/edges';
import { hidesAll } from './core/covers';
import { worldRests } from './core/room';
import { TurnSign, mustTurn } from './turn';
import { warmFonts } from './core/fonts';
import { titleScreen } from './screens/title';
import { selectScreen } from './screens/select';
import { createScreen } from './screens/create';
import { Herald, quickSec, readSec, WAIT } from './hud/herald';
import { createHud } from './hud/hud';
import type { Say } from './hud/moments';
import { createPanel, far, panelReady } from './panels';
import { dialogView } from './panels/dialog';
import type { DialogSpec } from '../contracts/sim';
import { hideTip } from './core/tip';
import { SystemLayer } from './system';
import { LoadScreen } from './loading';
import { installEngraving } from './icons/engraving';
import { Desk } from './account/desk';
import { Notices } from './social/notices';
import { QuickWheel } from './social/wheel';
import { nearestInteractable } from '../sim/world/interactables';
import './styles/base.css';
import './styles/screens.css';
import './styles/hud.css';
import './styles/touch.css';
import './styles/panels.css';
import './styles/bag.css';
import './styles/buildings.css';
import './styles/stations.css';
import './styles/forge.css';
import './styles/portal.css';
import './styles/harbor.css';
import './styles/hero.css';
import './styles/chapters.css';
import './styles/talk.css';
import './styles/account.css';
import './core/shell.css';
import './social/social.css';
import './styles/tight.css';
import './styles/flat.css';
import './cursor/cursor.css';
import { installStandin } from './cursor/standin';

/** Steht nur, bis das nachgeladene Fenster da ist */ const SOON = 'Einen Moment …';

/** Ohne Ladebild in die Welt, also aus einem Film: So lange (s) wartet das Vorzeichnen der Ausrüstung und des Standbilds, sonst fiele es in die ersten Bilder */ const AFTER_CUT = 0.7;
/** So oft (s) prüft die Oberfläche, ob ein Fenster das Bild ganz abdeckt */ const COVER_S = 0.5;
const SCREENS: Partial<Record<ScreenId, (ui: Ui) => View>> = { title: titleScreen, select: selectScreen, create: createScreen, /* nachgeladen, siehe showScreen */ result: (ui) => far.now!.resultScreen(ui) };
/** Jedes Gebäude und die Karte öffnen sich mit eigenem Klang */ const OPENS: Partial<Record<PanelName, UiSound>> = { smithy: 'ui_open_smithy', archive: 'ui_open_archive', board: 'ui_open_archive', harbor: 'ui_open_archive', altar: 'ui_open_sanctuary', sanctuary: 'ui_open_sanctuary', market: 'ui_open_market', training: 'ui_open_training', portal: 'ui_open_portal', map: 'ui_map_open', inventory: 'ui_bag_open' };
/** … und schließt sich so */ const SHUTS: Partial<Record<PanelName, UiSound>> = { map: 'ui_map_close', inventory: 'ui_bag_close' };
/** So lange nimmt eine frisch geöffnete Rückfrage keine Antwort an: Der Tastendruck, der sie öffnete, darf sie nicht beantworten. */ const ASK_GUARD_MS = 250;
/** So lange wartet ein erreichtes Ziel höchstens auf freien Platz */ const SEAT_WAIT_MS = 12000;
warmFonts();
/** Fließtext wird auch bei kleinster Größe nicht kleiner. */ const MIN_REM = 12;

/** Verwaltet Bildschirme, Fenster, Dialoge und Meldungen. */
class UiShell implements Ui {
  phone = false; portrait = false; panel: PanelName | null = null;
  private screenLayer = h('div.layer.layer-screen'); private hudLayer = h('div.layer.layer-hud'); private panelLayer = h('div.layer.layer-panel'); private modalLayer = h('div.layer.layer-modal'); private toastBox = h('div.toasts', { role: 'status', 'aria-live': 'polite' });
  private screen: View | null = null; private hud: View | null = null; private panelView: View | null = null; private dialog: { view: View; id: string } | null = null; private asking: ((v: boolean) => void) | null = null;
  /** Störungen: liegen über allem, auch über Rückfragen */ private system: SystemLayer;
  /** Fenster, aus dem ein weiteres geöffnet wurde (Pause → Einstellungen), samt Fokus darin */ private stack: { name: PanelName; arg?: string; focus: FocusMark | null }[] = [];
  /** Fokus unter dem Fenster, unter der Rückfrage und unter einer Störung */ private below: Record<'panel' | 'ask' | 'system' | 'load' | 'turn', FocusMark | null> = { panel: null, ask: null, system: null, load: null, turn: null };
  /** Ladebild: liegt über dem Spiel und allen Fenstern, nur Störungen und Meldungen bleiben davor */ private loading = new LoadScreen((up) => this.veiled(up));
  /** Telefon hochkant: Das Spiel wartet, bis es quer liegt */ private turn = new TurnSign();
  private guard: PressGuard; private hudFor: GameSession | null = null;
  /** Blätter rund ums Konto, über Fenstern und Dialogen */ private desk: Desk; /** Einladungen und Fragen der Gruppe, halten nichts an */ private notices: Notices; /** Schnellchat */ private wheel: QuickWheel;
  constructor(readonly root: HTMLElement, readonly app: AppApi, readonly input: InputApi, readonly render: RenderApi, readonly audio: AudioApi) {
    installEngraving(root); this.desk = new Desk(this, () => { this.guard?.cover(); this.syncInput(); }); this.wheel = new QuickWheel(this); this.notices = new Notices(this);
    root.append(this.hudLayer, this.wheel.layer, this.screenLayer, this.panelLayer, this.desk.layer, this.modalLayer, this.notices.layer, this.askLayer, h('div.layer.layer-toast', this.toastBox), this.loading.el); app.curtain = this.loading;
    this.system = new SystemLayer(this, () => this.disturbed()); this.system.el.addEventListener('focusin', (e) => { const from = e.relatedTarget; if (from instanceof HTMLElement && !this.system.el.contains(from)) this.below.system = markFocus(root, from); }); root.append(this.system.el, this.turn.el, h('i.frames', { 'aria-hidden': 'true' })); this.system.sync();
    this.guard = new PressGuard(root); this.measure(); this.followSystem(); this.applySettings(); followNews(this); followInstall(this);
    const edges = new ScrollEdges(root); for (const l of [this.screenLayer, this.panelLayer, this.desk.layer, this.modalLayer, this.askLayer]) edges.watch(l);
    // Beim Drehen meldet iOS die Größe in mehreren Schritten, teils zu früh. Maßgeblich ist, was die Oberfläche wirklich einnimmt.
    const sized = () => this.measure(); new ResizeObserver(sized).observe(root); addEventListener('resize', sized); addEventListener('orientationchange', () => setTimeout(sized, 250)); visualViewport?.addEventListener('resize', sized);
    // Zurück aus dem Seitenspeicher des Browsers: Inzwischen kann das Gerät gedreht worden sein, und die Seite liegt mitunter verschoben.
    addEventListener('pageshow', (e) => { if (e.persisted) { this.size = ''; sized(); this.refresh(); } });
    app.on('screen', (s) => this.showScreen(s)); app.on('session', (s) => { const moved = this.sameRun(s); if (moved) this.dropDialog(); else if ((this.acting || this.keeping) && app.screen === 'game') this.rebuilt = true; else this.clear(); this.syncKit(); this.mountHud(); if (moved) this.refresh(); });
    app.on('panel', (p) => (p.startsWith('shop:') ? this.open('shop', p.slice(5)) : this.open(p))); app.on('dialog', (d) => this.showDialog(d)); app.on('toast', (t) => this.toast(t.text, t.tone, 'type' in t)); /* Ereignisse der Welt tragen ihre Art, Meldungen der App nicht */
    app.on('prologOffer', () => { const at = app.screen; void this.confirm({ title: 'Die alte Straße', text: 'Willst du erleben, wie deine Reise begonnen hat? Es dauert etwa zehn Minuten.', yes: 'Ja, zeig es mir', no: 'Nein, ans Feuer' }).then((ok) => { if (ok) app.prolog?.accept(); else if (app.screen === at) app.prolog?.decline(); /* sonst ging es inzwischen woandershin */ }); });
    app.on('profile', () => { this.syncKit(); this.warm(); this.refresh(); }); app.on('paused', () => this.hush()); app.on('settings', () => { this.applySettings(); this.refresh(); }); this.groupSeen = this.groupKey(); app.social.on('change', () => { const k = this.groupKey(); if (k === this.groupSeen) return; this.groupSeen = k; this.refresh(); }); app.on('account', () => { this.refresh(); this.desk.sync(); });
    app.draft = baseSteps;
    app.uiBusy = () => (!!this.panel && this.panel !== 'pause') || !!this.dialog || !!this.asking || this.desk.open || !!this.system.window;
    app.on('paused', (p) => { if (p && app.screen === 'game' && !this.panel && !this.dialog && !this.asking && !this.desk.open && (app.alone || !this.system.window) && !(this.turn.on && app.session?.state.run.phase === 'hub')) this.open('pause'); });
    app.on('sim', (e) => { if (e.type === 'dialogClose' && e.playerId === app.session?.localId && this.dialog?.id === e.id) { this.dropDialog(); this.uncover(); } if (e.type === 'runEnd') this.clear();
      // Zu mehreren läuft die Welt hinter dem Fenster weiter: Wer dabei zu Boden geht, soll es sehen
      if (e.type === 'downed' && e.actorId === app.session?.localId && this.panel && this.panel !== 'chat' && !this.rests) this.closeAll(); });
    // Geht der letzte Mitspieler, während ein Fenster offen ist, darf die Welt von da an ruhen. Gespräche regeln das selbst: Ihre Antwort braucht einen Schritt.
    app.on('frame', ({ dt }) => { this.syncDevice(); if (this.warmIn > 0 && (this.warmIn -= dt) <= 0) this.warm(); if (this.panel && !this.dialog && !app.paused && app.screen === 'game' && this.rests) app.setPaused(true); if (this.loading.up && this.loading.solid) this.hud?.prepare?.(); else this.hud?.frame?.(dt); /* Titel und Hinweise beginnen erst, wenn man sie sieht */ this.panelView?.frame?.(dt); this.screen?.frame?.(dt); this.hide(dt); });
    input.onAction((a, down) => this.action(a, down));
    root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = (e.target as Element).closest?.('button:not(:disabled)'); if (b && !b.contains(e.relatedTarget as Node | null)) audio.ui('hover'); }, { passive: true });
    installFocusNav(this, () => this.back());
    installStandin();
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.app.screen !== 'game') this.back(); });
  }

  /** Tastenbelegung der eigenen Figur an die Eingabe melden (aus einer Welt über das Netz kommt sie nicht mit). */
  private syncKit() { const c = this.app.character; this.input.setKit?.(c ? { ...c.loadout, weapon: c.equipment.weapon?.weapon } : null); }

  // ---- Bildschirme
  /** Ein Ausbau baut die Zuflucht mitten in einer Aktion neu auf; das Fenster, aus dem er kam, bleibt dann offen. */
  private acting = false; private rebuilt = false; /** Dasselbe, wenn der Aufbau erst hinter dem Ladebild folgt */ private keeping = false;
  /** Das Ladebild kam oder ging. Solange es steht, nimmt darunter nichts etwas an; beim Umbau der Zuflucht bleiben offene Fenster bedienbar. */
  private veiled(up: boolean) {
    this.keeping = up && this.acting; if (!this.loading.solid) return this.syncInput(); if (up) { this.below.load = markFocus(this.root); hideTip(); return this.syncInput(); }
    this.syncInput(); const mark = this.below.load, top = this.dialog?.view ?? this.panelView ?? this.screen; this.below.load = null; if (top && !this.asking && !this.desk.open && !this.system.window) this.startFocus(top, mark);
  }
  private showScreen(s: ScreenId) {
    if (this.rebuilt && s === 'game') { this.rebuilt = false; return this.syncInput(); }
    this.rebuilt = false; this.guard.cover(); if (s === 'result') this.endRun();
    this.screen?.dispose?.(); this.screen = null; this.clear();
    if (s === 'result' && !far.fetch()) { /* nur wer noch nicht gespielt hat, wartet hier: Abrechnung einer früheren Mission gleich vom Titel aus */ this.toast(SOON); void far.whole().then(() => { this.unsay(SOON); if (this.app.screen === s && !this.screen) this.showScreen(s); }); }
    const make = s === 'result' && !far.now ? null : SCREENS[s]; this.screen = make ? make(this) : null; if (this.screen) this.screen.el.dataset.screen = s; this.screenLayer.replaceChildren(...(this.screen ? [this.screen.el] : []));
    this.mountHud(); this.syncInput(); if (this.screen) this.startFocus(this.screen);
  }
  /** Dieselbe Mission, jetzt vom Server gerechnet: Offene Fenster bleiben offen. */
  private sameRun(s: GameSession | null) { const was = this.hudFor; return !!s && !!was && was !== s && this.app.screen === 'game' && s.role === 'client' && was.role === 'solo' && was.state.run.phase === 'active' && s.state.spec.seed === was.state.spec.seed; }
  /** Je Welt genau eine Anzeige: Beim Weltwechsel melden sich Sitzung und Bildschirm nacheinander. */
  private mountHud() {
    const s = this.app.screen === 'game' ? this.app.session : null; if (s && this.hud && this.hudFor === s) return;
    this.hud?.dispose?.(); this.hudFor = s; this.hud = s ? createHud(this) : null; if (!s) for (const n of this.says.clear()) if (n.text && !n.world) this.toast(n.text, n.tone as Tone);
    this.hudLayer.replaceChildren(...(this.hud ? [this.hud.el] : [])); if (s && !this.loading.up) this.warmIn = AFTER_CUT; else this.warm();
  }
  /** Wer mit wem spielt: Portal, Karte und Übungsplatz hängen daran. Besucher und Laufzeit ändern sich ständig und zählen hier nicht. */ private groupSeen = '';
  private groupKey() { const { party } = this.app.social; return JSON.stringify([party?.id, party?.you, party?.run, party?.members]); }
  /** Ab dem Ladebild kommen die Umrisse der eigenen Sachen. In der Zuflucht ist Zeit: Die Bilder der eigenen Ausrüstung entstehen dort im Voraus. */
  private warmIn = 0; private warm() { const c = this.app.character; if (c && this.app.screen !== 'title') fetchShapes([...c.inventory, ...Object.values(c.equipment).filter((i) => !!i)].map((i) => i.baseId)); if (this.app.screen === 'game') far.fetch(); if (c && this.app.screen === 'game' && this.app.session?.map.regionId === 'hub') { warmWares([...c.inventory, ...Object.values(c.equipment).filter((i) => !!i)]); readyStill(this, c); } }
  private refresh() { hideTip(); this.screen?.update?.(); this.panelView?.update?.(); this.hud?.update?.(); }

  // ---- Fenster
  open(name: PanelName, arg?: string) {
    if (this.panel === name && !arg) return;
    if (!panelReady(name)) { this.toast(SOON); const { screen } = this.app, under = this.panel; void far.whole().then(() => { this.unsay(SOON); if (this.app.screen === screen && this.panel === under && !this.dialog) this.open(name, arg); }); return; }
    const focus = markFocus(this.root); if (this.panel) this.stackUp(name, focus); else { this.below.panel = focus; this.audio.ui(OPENS[name] ?? 'open'); }
    this.mountPanel(name, arg);
  }
  /** Nachschlagen und Miteinander legen sich über das offene Fenster und führen dorthin zurück; alles andere ersetzt es. Kein Fenster steht zweimal im Stapel. */
  private stackUp(name: PanelName, focus: FocusMark | null) {
    if (!['settings', 'guide', 'friends', 'person', 'chat'].includes(name)) { this.stack = []; return; } const at = this.stack.findIndex((x) => x.name === name); if (at >= 0) this.stack.length = at; else if (this.panel !== 'person' && this.panel !== name) this.stack.push({ name: this.panel!, arg: this.panel === 'chat' ? this.panelArg : undefined, focus });
  }
  private panelArg: string | undefined;
  private mountPanel(name: PanelName, arg?: string, focus: FocusMark | null = null) {
    this.panelArg = arg; hideTip(); this.guard.cover(); this.panelView?.dispose?.(); this.panel = name; this.panelView = createPanel(this, name, arg); this.panelView.el.dataset.panel = name;
    this.panelLayer.replaceChildren(h('div.layer.veil', { onclick: (e: MouseEvent) => { if (e.target === e.currentTarget && !this.phone) this.close(); } }, this.panelView.el)); this.syncInput(); this.startFocus(this.panelView, focus);
  }
  close() {
    if (!this.panel) return; const prev = this.stack.pop(); this.audio.ui(SHUTS[this.panel] ?? 'close'); if (prev) return this.mountPanel(prev.name, prev.arg, prev.focus); this.dropPanel(); this.uncover(); this.giveBack(this.below.panel);
  }
  closeAll() { this.stack = []; if (this.panel) { this.dropPanel(); this.uncover(); } }
  /** Schloss ein Tipp das letzte Fenster, ruht seine Stelle kurz: Der zweite eines Doppeltipps träfe sonst, was darunter lag. */
  private uncover() { if (!this.panel && !this.dialog) this.guard.cover(); }
  private dropPanel() { hideTip(); this.panelView?.dispose?.(); this.panelView = null; this.panel = null; this.panelLayer.replaceChildren(); this.syncInput(); }
  /** Alles schließen, was sich auf die bisherige Lage bezog, auch offene Rückfragen. */
  private clear() { if (this.asking) this.answer(false); this.closeAll(); this.dropDialog(); }
  /** Tastatur und Gamepad beginnen an einer sinnvollen Stelle; hat die Ansicht selbst schon gewählt, bleibt es dabei. */
  private startFocus(view: View, mark: FocusMark | null = null) {
    if (this.input.device === 'touch') return; requestAnimationFrame(() => {
      const top = this.asking || this.desk.open ? null : this.dialog?.view ?? this.panelView ?? this.screen; if (top !== view || !view.el.isConnected || restoreFocus(this.root, mark)) return;
      if (!view.el.contains(document.activeElement)) initialFocus(view.el)?.focus({ preventScroll: true });
    });
  }
  /** Nach dem Schließen dorthin zurück, wo der Fokus vorher war; ist die Stelle inzwischen gewichen, an den Anfang der Ansicht. Im Spiel gehören die Tasten der Figur. */
  private giveBack(mark: FocusMark | null) {
    if (this.input.device === 'touch' || !(this.panel || this.dialog || this.screen) || restoreFocus(this.root, mark) || !mark) return; const top = topLayer(this.root); if (top) initialFocus(top)?.focus({ preventScroll: true });
  }
  private showDialog(spec: DialogSpec) {
    this.closeAll(); this.dropDialog(); // Den Klang bringt das Ereignis selbst mit, ein Segen klingt anders als ein Gespräch.
    const view = dialogView(this, spec); view.el.dataset.dialog = spec.kind; view.el.dataset.dialogId = spec.id; view.el.setAttribute('aria-modal', 'true'); this.dialog = { view, id: spec.id }; this.modalLayer.replaceChildren(h('div.layer.dialog-veil', view.el)); this.syncInput();
  }
  /** Notausgang für Dialoge, deren Bestätigung nie eintrifft (z. B. nach einem Verbindungsabbruch). */
  dismissDialog() { this.dropDialog(); this.uncover(); }
  private dropDialog() { if (!this.dialog) return; this.dialog.view.dispose?.(); this.dialog = null; this.modalLayer.replaceChildren(); this.syncInput(); }
  /** Darf die Welt gerade stehen? In der Zuflucht läuft sie beim Schreiben weiter: Dort stehen andere, denen man zuschaut. */
  private get rests() { return worldRests(this.app.session) && !(this.panel === 'chat' && this.app.session?.state.run.phase === 'hub'); }
  quickbar() { this.wheel.toggleStrip(); }
  /** Solange etwas offen ist, ruht die Spielsteuerung. Anhalten darf nur eine Welt auf diesem Gerät ohne weitere Menschen; in Gesellschaft läuft sie weiter. */
  private syncInput() {
    const busy = !!(this.panel || this.dialog || this.asking || this.desk.open || this.system.window), veil = this.loading.up, game = this.app.screen === 'game' || (this.app.screen === 'loading' && !!this.hud);
    this.input.setEnabled(game && !busy && !veil && !this.turn.on); this.root.classList.toggle('busy', busy); this.root.classList.toggle('chatting', this.panel === 'chat' && !this.phone); if (busy || veil || !game) this.wheel?.close(); this.root.classList.toggle('in-game', game); this.root.classList.toggle('resting', this.panel === 'pause'); this.root.classList.toggle('asked', !!(this.asking || this.system.window)); document.body.classList.toggle('fight', game && !busy && !veil && this.app.session?.map.regionId !== 'hub'); this.ground(); this.seal();
    if (this.app.screen === 'game') this.app.setPaused((busy || this.turn.on) && this.rests); this.hush();
    this.reveal(); this.render.calm?.(busy || veil); // auch in Gesellschaft, wo die Welt weiterläuft: Umbauten der Oberfläche dürfen die Bildschärfe nie senken
  }
  /** Sekunden bis zum nächsten Blick, ob das offene Fenster oder das Dreh-Schild das Spielbild ganz abdeckt */ private coverIn = COVER_S;
  /** Etwas an den Fenstern ändert sich: Ab sofort wird wieder gezeichnet */
  private reveal() { this.coverIn = COVER_S; this.render.cover?.(false); }
  /** Am Telefon füllt jedes Fenster den Bildschirm. Dahinter muss die Welt nicht gezeichnet werden: Das Gerät kühlt ab. Nachgemessen wird immer wieder, denn Größe und Gestaltung können sich ändern. */
  private hide(dt: number) { const top = this.turn.on ? this.turn.el : this.panelView?.el; if (!top || this.loading.up || (this.coverIn -= dt) > 0) return; this.coverIn = COVER_S; this.render.cover?.(hidesAll(top, this.root)); }
  /** Welt und Musik treten hinter Fenstern zurück, nicht aber hinter Gesprächen und den Einstellungen: Dort will man hören, was man regelt. */
  private hush() { const game = this.app.screen === 'game', p = this.panel; this.audio.focus?.(game && p && p !== 'settings' ? (p === 'pause' ? 'pause' : 'window') : null, game && this.app.paused); }
  /** Seitengrund in der Farbe dessen, was den Bildrand füllt (shell.css): Fenster füllen das Telefon, Rückfragen und Störungen verdunkeln es wieder. Safari bis 18 färbt seine Leisten nach `theme-color`, ab 26 nach dem Seitengrund. */
  private ground() {
    const night = this.phone && !!(this.panel || this.desk.open) && !this.asking && !this.system?.window; document.documentElement.classList.toggle('night', night);
    const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]'), tone = night ? '#1d1928' : '#0b0a10'; if (meta && meta.content !== tone) meta.content = tone;
  }
  /** Was unter der obersten Ebene liegt, ist weder antippbar noch mit Tab erreichbar. Die Touch-Ebene legt src/input selbst an. */
  private seal() {
    const lost = !!this.system?.window, top = this.turn.on ? 7 : lost ? 6 : this.loading.up && this.loading.solid ? 5 : this.asking || this.desk.open ? 4 : this.dialog ? 3 : this.panel ? 2 : 1, touch = this.root.querySelector<HTMLElement>(':scope>.touch-layer');
    const rule: [HTMLElement | null, boolean][] = [[touch, top > 1 || this.loading.up], [this.hudLayer, top > 1 || this.loading.up], [this.screenLayer, top > 1], [this.panelLayer, top > 2], [this.modalLayer, top > 3], [this.notices?.layer ?? null, top > 3], [this.wheel?.layer ?? null, top > 1], [this.desk.layer, top > 4 || !!this.asking], [this.askLayer, top > 4]]; for (const [el, off] of rule) if (el && el.inert !== off) el.inert = off;
  }
  /** Eine Störung kam oder ging. Danach steht der Fokus wieder dort, wo er vorher war; vom Finger bedient braucht es keinen. */
  private disturbed() {
    this.syncInput(); if (this.system.window) return; const mark = this.below.system; this.below.system = null; if (this.input.device === 'touch' || !(this.asking || this.desk.open || this.panel || this.dialog || this.screen) || restoreFocus(this.root, mark)) return;
    const top = topLayer(this.root); if (top) initialFocus(top)?.focus({ preventScroll: true });
  }
  private action(a: UiAction, down = true) {
    if (a === 'quickchat') { if (!down || (this.app.screen === 'game' && !this.root.classList.contains('busy') && !this.loading.up)) this.wheel.hold(down); return; }
    if (this.app.screen !== 'game' || this.system.window || this.loading.up) return; if (this.asking) { if (a === 'menu') this.answer(false); return; } if (this.desk.open) { if (a === 'menu') this.desk.back(); return; } if (this.dialog) { if (a === 'menu') this.dialog.view.back?.(); return; }
    if (a === 'menu') { if (this.wheel.up) this.wheel.close(); else if (this.panel) this.back(); else this.open('pause'); return; }
    if (a === 'interact') return this.approach(); if (this.panel === a) { this.audio.ui(SHUTS[a] ?? 'close'); return this.closeAll(); }
    if (!this.panel || ['inventory', 'character', 'map', 'friends'].includes(this.panel)) this.open(a, a === 'inventory' ? bestNews(this.app)?.uid : undefined);
  }
  /** Die Taste zum Interagieren spricht auch andere Spieler an, solange an der Stelle nichts anderes auf sie wartet. */
  private approach() {
    const { session: s, social, settings } = this.app, me = s?.state.actors.find((x) => x.id === s.localId), who = settings.showOthers === false ? null : social.nearby; if (this.panel || !s || !me || !who || s.state.run.phase !== 'hub' || nearestInteractable(s.state.interactables, me.x, me.z)) return; this.click(); this.open('person', who.id);
  }
  private back() {
    if (this.system.back() || (this.loading.up && this.loading.solid)) return; if (this.asking) return this.answer(false); if (this.desk.open) return this.desk.back(); if (this.dialog) return void this.dialog.view.back?.();
    if (this.panel) { if (!this.panelView?.back?.()) this.close(); return; } this.screen?.back?.();
  }

  // ---- Dienste für Ansichten
  /** Meldungen: höchstens drei zugleich, besondere (`epic`) nacheinander, damit sie kein Fenster zudecken. */
  toast(text: string, tone: Tone = 'info', /** aus der laufenden Welt, nicht von der App */ world = false) {
    const shown = [...this.toastBox.children] as HTMLElement[]; if (shown.some((e) => e.dataset.t === text && !e.classList.contains('out')) || this.epics.includes(text)) return;
    if (this.hud && this.app.screen === 'game' && (!this.root.classList.contains('busy') || this.root.classList.contains('chatting'))) return this.announce(text, tone, world);
    if (tone === 'epic' && shown.some((e) => e.classList.contains('epic'))) { this.epics.push(text); return; }
    const el = h('div.toast.wait', { class: tone, 'data-t': text, ...(world ? { 'data-world': '1' } : {}) }, text); this.toastBox.append(el); while (this.toastBox.children.length > 3) this.toastBox.firstElementChild!.remove(); this.tally(); clearTimeout(this.seatIn); requestAnimationFrame(() => this.seat());
  }
  /** Ab jetzt ist die Meldung zu sehen und ihre Zeit läuft. */
  private show(el: HTMLElement) {
    const text = el.dataset.t!, epic = el.classList.contains('epic'), stay = toastMs(text); el.classList.remove('wait'); if (epic && text.startsWith('Ziel erreicht')) this.audio.ui('ui_goal'); setTimeout(() => el.classList.add('out'), stay);
    setTimeout(() => { el.remove(); this.tally(); const next = epic ? this.epics.shift() : undefined; if (next) this.toast(next, 'epic'); }, stay + 300);
  }
  private seatIn: ReturnType<typeof setTimeout> | undefined; /** seit wann ein Ziel auf freien Platz wartet */ private seatSince = 0; /** so viele Meldungen fasst der gewählte Platz */ private seated = 0;
  /** Setzt die Meldungen dahin, wo sie weder Schrift noch Knöpfe verdecken, und rückt sie nach, wenn sich das Fenster darunter ändert. Ein erreichtes Ziel wartet, bis Platz ist; alles andere ist eine Antwort auf den Spieler und kommt sofort. */
  private seat() {
    clearTimeout(this.seatIn); const b = this.toastBox, list = [...b.children] as HTMLElement[], waiting = list.filter((e) => e.classList.contains('wait')); if (!list.length) { this.seatSince = 0; return; }
    if (this.root.classList.contains('in-game') && !this.root.classList.contains('busy')) { b.removeAttribute('style'); b.classList.remove('slim'); waiting.forEach((e) => this.show(e)); this.seatIn = setTimeout(() => this.seat(), 300); return; } /* Fenster zu: Den Platz nennt die Spielanzeige */
    const inset = getComputedStyle(this.root), px = (k: string) => parseFloat(inset.getPropertyValue(k)) || 0, w = this.root.clientWidth, height = this.root.clientHeight, sl = Math.max(6, px('--sl')), sr = Math.max(6, px('--sr')), sb = px('--sb');
    const areas = [{ x0: sl, y0: Math.max(4, px('--st')), x1: w - sr, y1: height - Math.max(4, sb) }]; if (sb > 15 && !this.portrait) /* neben dem Strich für die Home-Geste */ areas.push({ x0: sl, y0: height - sb - 2, x1: w / 2 - 135, y1: height - 1 }, { x0: w / 2 + 135, y0: height - sb - 2, x1: w - sr, y1: height - 1 });
    const measure = (max: number, slim: boolean): Shape => { b.classList.toggle('slim', slim); b.style.width = 'max-content'; b.style.maxWidth = `${max}px`; return { w: Math.ceil(b.offsetWidth), h: Math.ceil(b.offsetHeight) }; }, wide = Math.min(544, areas[0]!.x1 - areas[0]!.x0), forms: [number, boolean][] = [[wide, false], [290, false], [220, false], [170, false], [wide, true], [230, true]];
    const layers = this.asking ? [this.askLayer] : this.dialog ? [this.modalLayer] : this.desk.open ? [this.desk.layer] : this.panel ? [this.panelLayer] : [this.screenLayer], scene = readScene([...layers, this.notices.layer], areas);
    const at = b.getBoundingClientRect(); if (!waiting.length && this.seated === list.length && isFree({ x0: at.left, y0: at.top, x1: at.right, y1: at.bottom }, scene)) { this.seatIn = setTimeout(() => this.seat(), 300); return; }
    const shapes = forms.map(([m, s]) => measure(m, s)), spot = findSpot(shapes, scene); this.seated = list.length;
    if (spot) { const [m, s] = forms[spot.shape]!; b.classList.toggle('slim', s); Object.assign(b.style, { maxWidth: `${m}px`, left: `${spot.x}px`, top: `${spot.y}px`, transform: 'none' }); }
    const now = performance.now(), hold = !!spot?.over && waiting.length > 0 && list.every((e) => e.classList.contains('epic')); if (!hold) this.seatSince = 0; else this.seatSince ||= now;
    if (!hold || now - this.seatSince > SEAT_WAIT_MS) waiting.forEach((e) => this.show(e)); this.seatIn = setTimeout(() => this.seat(), 300);
  }
  /** Alles, was im Spiel kurz angesagt wird, in einer Schlange (hud/herald.ts); sie überdauert den Umbau der Anzeige. */ readonly says = new Herald<Say>();
  private announce(text: string, tone: Tone, world: boolean) {
    const fight = (this.app.session?.state.mood.danger ?? 0) > 0.3, rank = tone === 'bad' || tone === 'epic' ? 2 : 1;
    if (tone === 'epic' && world) this.says.outdate((n) => !!n.world && n.tone === 'info'); // „6 Glieder gelöst“: Die Anleitung dazu braucht niemand mehr
    this.says.push({ key: `say ${text}`, rank, hold: readSec(text, fight), least: quickSec(text), wait: WAIT[rank], text, tone, world, make: () => h('div.zone.toast', { class: tone, 'data-t': text }, h('p', text)), cue: tone === 'epic' && text.startsWith('Ziel erreicht') ? () => this.audio.ui('ui_goal') : undefined });
  }
  /** Eine Meldung hat sich erledigt, bevor ihre Zeit um ist. */
  private unsay(text: string) { this.says.clear((n) => n.text === text); for (const e of this.toastBox.querySelectorAll<HTMLElement>('.toast')) if (e.dataset.t === text) e.remove(); this.tally(); }
  private epics: string[] = [];
  /** Das Ergebnis löst die Meldungen des Laufs ab; was die App selbst meldet, etwa zum Speichern, bleibt stehen. */
  private endRun() { this.says.clear((n) => !!n.world || (!!n.text && onlyUnderway(n.text))); this.epics = []; for (const e of this.toastBox.querySelectorAll('[data-world]')) e.remove(); this.tally(); }
  /** Titel und Hinweise weichen Meldungen; das Stylesheet liest ihre Zahl an der Wurzel ab. */
  private tally() { const n = this.toastBox.childElementCount; this.root.classList.toggle('toasts-1', n > 0); this.root.classList.toggle('toasts-2', n > 1); }
  /** Rückfrage. Bei Endgültigem liegt der Fokus auf „Abbrechen“; der letzte Knopf bestätigt. */
  confirm(spec: ConfirmSpec): Promise<boolean> {
    if (this.asking) this.answer(false); this.below.ask = markFocus(this.root); const born = performance.now();
    const reply = (v: boolean) => () => { if (performance.now() - born < ASK_GUARD_MS) return; this.click(); this.answer(v); };
    const no = btn(this, spec.no ?? 'Abbrechen', reply(false), { sound: false }), yes = btn(this, spec.yes, reply(true), { tone: spec.danger ? 'danger' : 'primary', sound: false });
    this.askLayer.replaceChildren(h('div.layer.veil.ask-veil', h('div.ask', { class: spec.body ? 'roomy' : '', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': spec.title, 'aria-describedby': 'ask-text' }, h('h3', spec.title), spec.body ? [h('p.sr', { id: 'ask-text' }, spec.text), spec.body] : h('p.scroll', { id: 'ask-text' }, spec.text), h('div.row', no, yes))));
    return new Promise((res) => { this.asking = res; this.syncInput(); (spec.danger ? no : yes).focus({ preventScroll: true }); });
  }
  private askLayer = h('div.layer.layer-ask');
  private answer(v: boolean) { const f = this.asking; this.asking = null; this.askLayer.replaceChildren(); this.syncInput(); this.giveBack(this.below.ask); f?.(v); }
  act(action: MetaAction, success?: string, sound: Parameters<AudioApi['ui']>[0] = 'success', pitch?: number): ActionResult {
    let r!: ActionResult; this.keepOpen(() => { r = this.app.act(action); }); if (r.ok) this.guard.settle(); this.audio.ui(r.ok ? sound : 'error', r.ok ? pitch : undefined);
    if (!r.ok) this.toast(r.message ?? 'Das geht gerade nicht.', 'bad'); else {
      // Erreichte Ziele hängen an der Meldung der Aktion; auf dem Telefon wird daraus sonst ein Textblock.
      const [own = '', ...goals] = (r.message ?? '').split(/(?: · |^)Ziel erreicht: /); const text = success ?? own;
      if (text) this.toast(text, 'good'); goals.forEach((g) => this.toast(`Ziel erreicht: ${g}`, 'epic'));
    }
    return r;
  }
  keepOpen(fn: () => void) { const outer = this.acting; this.acting = true; try { fn(); } finally { this.acting = outer; } }
  click() { this.audio.ui('click'); }
  /** Ein Versprechen geht auch: Safari lässt nur innerhalb der Geste kopieren, der Text darf aber nachkommen. Scheitert das Versprechen, scheitert auch dieses. */
  async copy(from: string | Promise<string>, done: string) {
    if (typeof from !== 'string' && typeof ClipboardItem === 'function') try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': from.then((t) => new Blob([t], { type: 'text/plain' })) })]); return this.toast(done, 'good'); } catch { /* unten noch einmal, wenn der Text da ist */ }
    const text = await from; try { await navigator.clipboard.writeText(text); this.toast(done, 'good'); }
    catch { const t = h<HTMLTextAreaElement>('textarea', { style: 'position:fixed;opacity:0' }); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); this.toast(ok ? done : 'Kopieren geht hier nicht. Markiere den Text bitte von Hand.', ok ? 'good' : 'bad'); }
  }

  // ---- Größe und Darstellung
  private size = '';
  private measure() {
    const w = this.root.clientWidth || innerWidth, ht = this.root.clientHeight || viewH(), size = `${w}x${ht}`, short = Math.min(w, ht), phone = short < 500, portrait = ht > w, was = `${this.phone}${this.portrait}`;
    if (size !== this.size) { this.size = size; hideTip(); this.reveal(); if (scrollX || scrollY) scrollTo(0, 0); } // Kurzinfos hingen an der alten Stelle; nach dem Drehen lässt iOS die Seite mitunter verschoben stehen
    const base = phone ? Math.max(13.5, Math.min(16, short / 27.5)) : Math.max(13.5, Math.min(20, Math.min(w / (portrait ? 52 : 85), ht / (portrait ? 70 : 48))));
    this.phone = phone; this.portrait = portrait; const rem = Math.max(MIN_REM, remOf(base, this.app.settings.uiScale ?? 1, w, ht, phone)); document.documentElement.style.fontSize = `${rem.toFixed(2)}px`;
    for (const [c, on] of [['phone', phone], ['port', portrait], ['land', !portrait], /* sehr große Schrift auf schmalem Telefon, siehe tight.css */ ['tight', phone && !portrait && w < 40 * rem], /* Safari mit Adressleiste, siehe flat.css */ ['shallow', phone && !portrait && ht <= 312], /* dazu große Schrift */ ['dense', phone && !portrait && ht <= 312 && ht < 18 * rem], /* große Schrift in voller Höhe, am Rechner ein flaches Fenster: Das Schild der Pause verdeckte sonst die eigene Figur */ ['crowded', !portrait && ht > 312 && (phone ? ht < 23 * rem : ht <= 560)]] as const) this.root.classList.toggle(c, on);
    const held = markFocus(this.root); if (this.turn.show(mustTurn({ phone, portrait }), this.root) && this.guard) { if (this.turn.on) this.below.turn = held; this.syncInput(); if (!this.turn.on) { if (this.input.device !== 'touch') restoreFocus(this.root, this.below.turn); this.below.turn = null; } }
    this.ground(); if (was !== `${phone}${portrait}`) this.refresh();
  }
  /** `touch`/`mouse`/`gamepad` am Wurzelelement folgen dem zuletzt benutzten Gerät. */
  private device = '';
  private syncDevice() { const d = this.input.device ?? (this.input.touch ? 'touch' : 'mouse'); if (d === this.device) return; this.device = d; for (const k of ['touch', 'mouse', 'gamepad']) this.root.classList.toggle(k, k === d); document.body.classList.toggle('padded', d === 'gamepad'); this.hud?.update?.(); }
  /** Wer im System weniger Bewegung wünscht, muss es hier nicht noch einmal suchen. Übernommen wird das genau einmal je Gerät und bei jeder Änderung im System; sonst entscheidet der Schalter in den Einstellungen. */
  private followSystem() {
    const q = matchMedia('(prefers-reduced-motion: reduce)'), take = () => { if (this.app.settings.reducedMotion !== q.matches) this.app.updateSettings((s) => { s.reducedMotion = q.matches; }); };
    const KEY = 'rd-motion-asked'; let asked = false; try { asked = !!localStorage.getItem(KEY); localStorage.setItem(KEY, '1'); } catch { /* ohne Speicher gilt der Wunsch des Systems bei jedem Start */ }
    if (q.matches && !asked && !this.app.profile.characters.length) take(); q.addEventListener('change', take);
  }
  private applySettings() {
    const s = this.app.settings; this.root.classList.toggle('reduced', s.reducedMotion); this.root.classList.toggle('contrast', !!s.highContrast); this.root.classList.toggle('mirrored', s.touch.mirrored); this.syncDevice(); this.measure();
  }
}

export function mountUI(root: HTMLElement, app: AppApi, input: InputApi, render: RenderApi, audio: AudioApi) { new UiShell(root, app, input, render, audio); }

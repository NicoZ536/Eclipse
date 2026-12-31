import type { ScriptValue } from '../../shape/scripts';
import { presetCamera, keyName, PAD_NAMES } from '../../shape/controls';
import { type GameData, musicOf, personName } from '../../shape/game';
import { type Block, type Menu, block, startMenus } from '../../shape/menus';
import { BASE, translator } from '../../shape/texts';
import { runGame } from '../../game/blueprints';
import { type OwnEvent, OwnWorld, TICK } from '../../game/world';
import { debug } from '../../scripting/run';
import { MENU_CSS, type MenuHost, MenuView, type Read, clockText } from './menus';
import { Hands } from './hands';
import { OwnSound } from './sound';
import { Stage } from './stage';
import type { OwnPack } from './pack';

/** Spielt ein eigenes Spiel ab: Ladebild, Titel, Spiel, Pause, Ende. Dieselbe Datei läuft im Editor und im ausgegebenen Paket. */
export interface PlayerOptions { /** Speicher für Bestwerte und Einstellungen; null = nichts merken */ store?: Pick<Storage, 'getItem' | 'setItem'> | null; seed?: number; /** gleich ins Spiel, etwa zum Ausprobieren eines Spielfelds */ straight?: { level: string } | null; /** Meldungen an den Editor */ tell?(e: { kind: 'fault'; text: string } | { kind: 'screen'; name: string } | { kind: 'end'; won: boolean }): void }
interface Prefs { volume: number; music: number; sfx: number; shake: boolean; large: boolean; language: string }
const TONE_OF: Partial<Record<OwnEvent['what'], string>> = { jump: 'jump', shoot: 'shoot', strike: 'strike' };

export class Player {
  readonly stage: Stage; readonly menus: MenuView; readonly hands: Hands; readonly sound: OwnSound; world: OwnWorld | null = null; screen: 'title' | 'game' | 'end' | 'loading' = 'loading'; prefs: Prefs; players = 1;
  private canvas: HTMLCanvasElement; private notes: HTMLElement; private tip: HTMLElement; private acc = 0; private raf = 0; private last = 0; private t_: (s: string) => string = (s) => s; private values: Record<string, ScriptValue>; private key: string; private over = false; private loaded = 0; /** Pause vom Editor */ frozen = false; private ended = false;
  constructor(readonly root: HTMLElement, private pack: OwnPack, private o: PlayerOptions = {}) {
    const doc = root.ownerDocument, css = doc.createElement('style'), { game, controls } = pack; css.textContent = MENU_CSS + PLAY_CSS; this.canvas = doc.createElement('canvas'); this.canvas.tabIndex = 0; this.notes = doc.createElement('div'); this.notes.className = 'sp-notes'; this.notes.setAttribute('role', 'status'); this.tip = doc.createElement('div'); this.tip.className = 'sp-tip'; this.tip.hidden = true; root.classList.add('sp-root'); root.append(css, this.canvas);
    this.key = `eigenes-spiel:${game.info.name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').slice(0, 40) || 'spiel'}`; const kept = this.read<{ prefs?: Partial<Prefs>; values?: Record<string, ScriptValue> }>(); this.values = kept?.values ?? {}; const lang = pack.texts.start || (pack.texts.langs.find((l) => doc.defaultView!.navigator.language.toLowerCase().startsWith(l.id))?.id ?? BASE);
    this.prefs = { volume: 80, music: 50, sfx: 80, shake: true, large: false, language: lang, ...kept?.prefs }; if (this.prefs.language !== BASE && !pack.texts.langs.some((l) => l.id === this.prefs.language)) this.prefs.language = lang;
    this.sound = new OwnSound((id) => this.bytes(id)); this.stage = new Stage(this.canvas, game, controls.camera ?? presetCamera('iso'), (id) => this.bytes(id)); this.hands = new Hands(root, this.canvas, controls.actions, 1, game.players); this.menus = new MenuView(root, this.host()); root.append(this.tip, this.notes); this.colors(); this.apply(); this.menus.use(pack.menus);
    this.hands.onAction = (id) => this.action(id); for (const t of ['pointerdown', 'keydown', 'touchend'] as const) root.ownerDocument.defaultView!.addEventListener(t, () => this.sound.unlock(), { passive: true }); new ResizeObserver(() => this.stage.resize()).observe(root);
    debug.watch = { before: () => false, passed() {}, fault: (_s, node, text) => this.o.tell?.({ kind: 'fault', text: `${text} (Baustein ${node})` }) };
  }
  private read<T>(): T | null { try { return JSON.parse(this.o.store?.getItem(this.key) ?? 'null') as T | null; } catch { return null; } }
  save() { if (this.world) this.values = { ...this.values, ...this.world.keep() }; try { this.o.store?.setItem(this.key, JSON.stringify({ prefs: this.prefs, values: this.values })); } catch { /* voll oder gesperrt: Dann merkt sich das Spiel nichts */ } }
  private async bytes(id: string): Promise<ArrayBuffer | null> { const f = this.pack.files[id]; if (!f) return null; const s = atob(f.data), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; }
  private colors() { const c = this.pack.game.info.colors, s = this.root.style; for (const k of ['back', 'panel', 'text', 'accent'] as const) s.setProperty(`--${k}`, c[k]); }
  private apply() { const p = this.prefs; this.sound.set({ volume: p.volume / 100, music: p.music / 100, sfx: p.sfx / 100 }); if (this.menus.large !== p.large) { this.menus.large = p.large; this.menus.fit(); } const tr = translator(this.pack.texts, p.language); this.t_ = (s) => tr(s) ?? s; this.root.lang = p.language; }

  private host(): MenuHost {
    return {
      value: (n) => this.value(n), press: (m, b, given) => this.press(m, b, given), picture: (id) => this.pack.menus.images[id]?.url ?? '', t: (s) => this.t_(s), tone: (n) => this.sound.play(n), touch: () => this.hands.touch,
      set: (n, v) => { if (n in this.prefs) { (this.prefs as unknown as Record<string, unknown>)[n] = v; this.apply(); if (n === 'language') this.menus.use(this.pack.menus); this.save(); } else if (this.world) { try { this.world.set(n, v); } catch { /* unbekannter Wert */ } } },
      choices: (n) => (n === 'language' ? [[BASE, 'Deutsch'], ...this.pack.texts.langs.map((l) => [l.id, l.name] as const)] : null),
    };
  }
  private value(n: string): Read | null {
    const num = (v: number, text = String(Math.round(v * 100) / 100).replace('.', ',')): Read => ({ text, n: v }); const w = this.world, h = w?.heroes[0];
    switch (n) { case 'zeit': return num(Number(w?.get('zeit') ?? 0), clockText(Number(w?.get('zeit') ?? 0))); case 'hp': return num(Math.ceil(h?.hp ?? 0)); case 'maxhp': return num(h?.maxHp ?? 1); case 'ende': return { text: this.t_(w?.verdict ?? ''), n: 0 }; case 'name': return { text: this.t_(this.pack.game.info.name), n: 0 }; case 'feld': return { text: this.t_(w?.level.name ?? ''), n: 0 }; case 'gegner': return num(w ? w.state.actors.filter((b) => b.team === 'foes' && !b.dead).length : 0); case 'laden': return num(this.loaded); }
    const mine = this.pack.game.values.some((v) => v.name === n) ? null : this.person(n); if (mine) return mine;
    if (n in this.prefs) { const v = this.prefs[n as keyof Prefs]; return { text: String(v), n: Number(v) || 0 }; } const own = this.pack.game.values.find((v) => v.name === n), v = w && n in w.values ? w.values[n]! : own ? this.values[n] ?? own.value : n in ZERO ? 0 : undefined; if (v === undefined) return null;
    /* Zeitwerte (Bestzeit, Restzeit) stehen wie die Uhr da */ return typeof v === 'number' ? num(v, own && /zeit$/i.test(own.name) ? (v ? clockText(v) : '–') : undefined) : typeof v === 'boolean' ? { text: v ? 'ja' : 'nein', n: +v } : { text: v, n: Number(v) || 0 };
  }

  /** Werte einzelner Personen: `{sieger}`, `{spieler}`, `{name1}`, `{punkte2}`, `{leben1}`, `{hp1}`, `{siege1}` */
  private person(n: string): Read | null {
    const w = this.world, { hero } = this.pack.game, of = (v: number, text = String(Math.round(v * 100) / 100).replace('.', ',')): Read => ({ text, n: v }); if (n === 'spieler') return of(w?.players ?? 1);
    if (n === 'sieger') { const p = w?.winner ?? -1; return { text: p === -1 ? '' : p < 0 ? this.t_('Niemand') : this.t_(personName(hero, p)), n: p + 1 }; }
    const m = /^(name|punkte|leben|hp|siege)([1-4])$/.exec(n), p = m ? Number(m[2]) - 1 : 0; if (!m) return null; if (!w || p >= w.players) return { text: '', n: 0 }; const b = w.heroes[p];
    switch (m[1]) { case 'name': return { text: this.t_(personName(hero, p)), n: 0 }; case 'hp': return of(Math.ceil(b?.hp ?? 0)); case 'siege': return of(w.legs[p] ?? 0); default: return of(Number(w.get(m[1]!, b?.id)) || 0); }
  }

  // ------------------------------------------------------------ Ablauf
  /** Begleitung: im Spiel die des Spielfelds, davor die des ganzen Spiels */
  private tune() { const { game } = this.pack; if (this.screen !== 'end') this.sound.music(this.screen === 'game' && this.world ? musicOf(game, this.world.level.id) : game.info.music); }
  /** Fenster einer Rolle; fehlt es, gibt es einen schlichten Ersatz, damit das Spiel nie stehen bleibt */
  private role(r: Menu['role']): Menu { return this.menus.role(r) ?? { ...startMenus(this.pack.game.info.name, '', []).find((m) => m.role === r)!, id: `~${r}` }; }
  private show(r: Menu['role']) { this.menus.show(this.role(r)); this.o.tell?.({ kind: 'screen', name: r }); }
  async start() {
    this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.loop(t)); if (this.o.straight) { this.begin(1, this.o.straight.level); return; }
    /* Das Ladebild zeigt echten Fortschritt: Dateien, dann der erste Aufbau des Bildes */ this.show('loading'); const ids = Object.keys(this.pack.files); for (const [i, id] of ids.entries()) { await this.bytes(id); this.loaded = ((i + 1) / (ids.length + 1)) * 100; await rest(); } this.demo(); await rest(); this.loaded = 100; await rest(120); this.menus.clear(); this.title();
  }
  /** Das erste Spielfeld steht still hinter dem Titel */
  private demo() { this.world = this.make(1, ''); this.stage.reset(); }
  private make(players: number, level: string): OwnWorld { const w = new OwnWorld(this.pack.game, players, this.o.seed ?? (Date.now() & 0xffffff), this.values, level); runGame(w, this.pack.game, this.pack.scripts); return w; }
  title() { this.save(); this.screen = 'title'; this.hands.rest(); this.menus.clear(); this.demo(); this.tune(); if (this.menus.role('title')) this.show('title'); else this.begin(1); }
  begin(players = this.players, level = '') {
    this.players = Math.min(4, Math.max(1, players)); this.over = this.ended = false; this.screen = 'game'; this.acc = 0; this.world = this.make(this.players, level); this.stage.reset(); this.hands.use(this.pack.controls.actions, this.players, this.pack.game.players); this.menus.clear(); if (this.menus.role('hud')) this.menus.show(this.role('hud'), true); this.hands.begin(); this.tune(); this.notes.replaceChildren(); this.o.tell?.({ kind: 'screen', name: 'game' }); this.canvas.focus({ preventScroll: true });
  }
  /** Ein offenes Fenster hält das Spiel an */ get halted(): boolean { return this.frozen || this.menus.shown.some((m) => m.stops || m.role === 'pause'); }
  pause(on: boolean) { if (this.screen !== 'game') return; const m = this.role('pause'); if (on && !this.menus.has(m.id)) { this.menus.show(m); this.hands.rest(); this.o.tell?.({ kind: 'screen', name: 'pause' }); } else if (!on) { this.menus.hide(m.id); this.resume(); } }
  private resume() { if (this.screen === 'game' && !this.halted) { this.hands.begin(); this.canvas.focus({ preventScroll: true }); } }
  private close(id: string) { this.menus.hide(id); this.resume(); }
  private action(id: string) {
    const top = this.menus.shown.filter((m) => m.role !== 'hud' && m.role !== 'title' && m.role !== 'loading').at(-1), mine = this.pack.menus.menus.find((m) => m.action === id); if (this.screen === 'end') return; if (id === 'pause' && top) { this.close(top.id); return; }
    if (mine && this.screen === 'game') { if (this.menus.has(mine.id)) this.close(mine.id); else { this.menus.show(mine); if (mine.stops || mine.role === 'pause') this.hands.rest(); } } else if (id === 'pause' && this.screen === 'game') this.pause(true);
  }
  private press(m: Menu, b: Block, given: string) {
    const w = this.world; if (m.id === '~gespraech') { this.close(m.id); return; } w?.emit({ what: 'knopf', name: `${m.id}.${b.id}`, actorId: w.heroes[0]?.id, text: given });
    switch (b.task) {
      case 'start': this.begin(1); break; case 'players': this.begin(Number(b.with) || 2); break; case 'level': this.begin(this.players, b.with ?? ''); break; case 'again': this.save(); this.begin(this.players, this.o.straight?.level ?? ''); break; case 'resume': this.pause(false); this.close(m.id); break; case 'title': if (this.o.straight) this.begin(1, this.o.straight.level); else this.title(); break;
      case 'open': if (b.with) { this.menus.show(b.with); if (this.halted) this.hands.rest(); } break; case 'close': this.close(m.id); break; case 'pause': this.pause(true); break; case 'language': this.menus.el && this.host().set('language', b.with || given || BASE); break; case 'full': { const d = this.root.ownerDocument; if (d.fullscreenElement) void d.exitFullscreen(); else void this.root.requestFullscreen?.().catch(() => {}); break; }
      case 'change': { const [, name = '', op = '', n = ''] = /^([^+\-=]+)([+\-=])(.+)$/.exec((b.with ?? '').replace(/\s/g, '')) ?? []; if (w && name in w.values) { const by = w.heroes[0]?.id ?? 0; if (op === '=') w.set(name, Number(n) || 0, by); else w.change(name, (op === '-' ? -1 : 1) * (Number(n) || 0), by); } break; }
    }
  }
  private hear(e: OwnEvent) {
    this.stage.hear(e); const tone = TONE_OF[e.what] ?? (e.what === 'hurt' ? (e.name === 'hero' ? 'hurt' : 'hit') : e.what === 'died' && e.name === 'hero' ? 'pop' : ''); if (tone) this.sound.play(tone);
    if (e.what === 'sound') this.sound.play(e.name); else if (e.what === 'text') this.note(e.text ?? ''); else if (e.what === 'talk') this.talk(e.name, e.text ?? ''); else if (e.what === 'fenster') { if (e.v) { this.menus.show(e.name); if (this.halted) this.hands.rest(); } else this.close(e.name); } else if (e.what === 'ende') this.over = true; else if (e.what === 'level') this.tune();
  }
  note(text: string) { const t = this.t_(text).trim(); if (!t) return; const d = this.root.ownerDocument.createElement('p'); d.textContent = t; this.notes.append(d); while (this.notes.children.length > 3) this.notes.firstChild!.remove(); setTimeout(() => d.remove(), 2600 + t.length * 30); }
  private talk(who: string, text: string) { const b: Block = block('box', { id: 'root', style: { dir: 'column', align: 'center', justify: 'end', pad: 2 }, kids: [block('box', { id: 'tafel', style: { dir: 'column', gap: 0.6, pad: 1.4, radius: 1, w: 40 }, kids: [...(who ? [block('text', { id: 'wer', text: who, style: { size: 1.2, bold: true } })] : []), block('text', { id: 'text', text }), block('button', { id: 'weiter', text: 'Weiter', tone: 'click', style: { w: 9 } })] })] }); this.menus.hide('~gespraech', true); this.menus.show({ id: '~gespraech', name: who || 'Gespräch', role: 'window', back: '', veil: 0.15, picture: '', stops: true, in: 'up', out: 'fade', dur: 0.2, tone: '', action: '', root: b }); this.hands.rest(); }

  // ------------------------------------------------------------ Bild
  private loop(now: number) { this.raf = requestAnimationFrame((t) => this.loop(t)); /* Nach verborgener Zeit nennt der Browser ein älteres Bild als die Uhr */ const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000)); this.last = now; try { this.frame(dt); } catch (e) { cancelAnimationFrame(this.raf); console.error(e); this.o.tell?.({ kind: 'fault', text: e instanceof Error ? e.message : String(e) }); } }
  frame(dt: number) {
    const w = this.world; this.sound.frame(); if (!w) { this.menus.update(); return; } const run = this.screen !== 'title' && this.screen !== 'loading' && !this.halted; if (this.screen === 'game') this.stage.rig.zoomBy(this.hands.zoom(), this.pack.controls.camera ?? presetCamera('iso'));
    if (run) { this.acc += dt; let n = 0; while (this.acc >= TICK && n++ < 6) { this.acc -= TICK; const { yaw } = this.stage.eye; w.inputs = w.heroes.map((h) => this.hands.sample(h.player, yaw, (x, y) => this.stage.ground_(x, y, h.y))); w.step(); for (const e of w.drain()) this.hear(e); if (this.halted) break; } if (n >= 6) this.acc = 0; }
    /* Ein offenes Fenster hält die Welt an. Was seine Knöpfe auslösen, geschieht trotzdem gleich: Im Laden kommt die Ware beim Kauf, nicht erst beim Schließen */ else if (this.screen === 'game' && !this.frozen && w.react()) for (const e of w.drain()) this.hear(e);
    this.stage.frame(w, run ? this.acc / TICK : 1, run || this.screen === 'title' ? dt : 0, !this.prefs.shake); this.prompt(w, run); this.menus.update();
    if (this.over && !this.ended) { this.ended = true; /* zwei Schritte warten: Der letzte Treffer und der Bestwert zählen noch */ for (let i = 0; i < 3; i++) { w.inputs = []; w.step(); for (const e of w.drain()) this.hear(e); } this.save(); this.screen = 'end'; this.hands.rest(); const won = w.phase === 'won'; this.o.tell?.({ kind: 'end', won }); setTimeout(() => { if (this.screen === 'end') { this.menus.clear((m) => m.role === 'hud'); this.show(won ? 'won' : 'lost'); } }, 500); }
  }
  /** „E Benutzen“ über dem, was die erste Figur erreichen kann */
  private prompt(w: OwnWorld, run: boolean) { const h = w.heroes[0], o = run && this.screen === 'game' && h && !h.dead && w.phase === 'play' ? w.reach(h) : null; this.tip.hidden = !o; if (!o) return; const a = this.pack.controls.actions.find((x) => x.id === 'use'), key = this.hands.device === 'pad' ? PAD_NAMES[a?.pad[0] ?? 3] : this.hands.device === 'touch' ? a?.touch?.sign : a?.keys[0]?.[0] && keyName(a.keys[0][0]), p = this.stage.screen(o.x, o.y + o.h + 0.5, o.z), text = `${key ?? ''} ${this.t_(o.name)}`; if (this.tip.textContent !== text) { const k = this.root.ownerDocument.createElement('kbd'); k.textContent = key ?? '•'; this.tip.replaceChildren(k, ` ${this.t_(o.name)}`); } this.tip.style.translate = `calc(${Math.round(p.x)}px - 50%) calc(${Math.round(p.y)}px - 100%)`; }
  /** Neuer Inhalt aus dem Editor */
  use(pack: OwnPack) { this.pack = pack; this.colors(); this.apply(); this.menus.use(pack.menus); this.stage.use(pack.game, pack.controls.camera ?? presetCamera('iso')); this.tune(); this.hands.use(pack.controls.actions, this.players, pack.game.players); }
  get content(): OwnPack { return this.pack; } get data(): GameData { return this.pack.game; }
  dispose() { cancelAnimationFrame(this.raf); this.save(); this.hands.dispose(); this.menus.dispose(); this.stage.dispose(); this.sound.dispose(); debug.watch = null; this.root.replaceChildren(); }
}
const ZERO: Record<string, 0> = { punkte: 0, leben: 0, runde: 0 }, rest = (ms = 0) => new Promise<void>((ok) => { setTimeout(ok, ms); });
export const PLAY_CSS = `
.sp-root{position:absolute;inset:0;overflow:hidden;background:var(--back);touch-action:none;user-select:none;-webkit-user-select:none}.sp-root>canvas{position:absolute;inset:0;width:100%;height:100%;display:block;outline:none}
.sp-notes{position:absolute;left:0;right:0;top:18%;display:grid;gap:6px;justify-items:center;pointer-events:none}.sp-notes p{margin:0;padding:8px 18px;max-width:80%;border-radius:10px;background:color-mix(in srgb,var(--panel) 90%,transparent);color:var(--text);font:600 clamp(15px,2.4vmin,24px)/1.3 system-ui,sans-serif;animation:sp-in .2s ease-out}@keyframes sp-in{from{opacity:0;transform:translateY(8px)}}
.sp-tip{position:absolute;left:0;top:0;pointer-events:none;padding:4px 10px;border-radius:8px;background:#000a;color:#fff;font:600 clamp(13px,2vmin,19px)/1.3 system-ui,sans-serif;white-space:nowrap}.sp-tip kbd{font:inherit;padding:0 7px;border-radius:5px;background:var(--accent);color:var(--back)}
.sp-touch{position:absolute;inset:0;touch-action:none}.sp-touch.off{display:none}.sp-stick{position:absolute;width:110px;height:110px;margin:-55px;border-radius:50%;border:2px solid #ffffff50;background:#0003;opacity:0;pointer-events:none}.sp-stick.on{opacity:1}.sp-stick::after{content:"";position:absolute;inset:27%;border-radius:50%;background:#ffffffb0;translate:var(--x,0%) var(--y,0%)}
.sp-thumbs{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));display:flex;flex-direction:row-reverse;gap:14px;align-items:flex-end}.sp-thumbs button{width:66px;height:66px;border-radius:50%;border:2px solid #ffffff80;background:color-mix(in srgb,var(--c) 75%,transparent);color:#fff;font:700 24px/1 system-ui,sans-serif;touch-action:none}.sp-thumbs button.on{filter:brightness(1.4)}.sp-pause{position:absolute;top:max(8px,env(safe-area-inset-top));left:50%;translate:120px 0;width:44px;height:44px;border-radius:12px;border:1px solid #ffffff60;background:#0006;color:#fff;font:700 15px/1 system-ui,sans-serif}
@media (prefers-reduced-motion:reduce){.sp-notes p{animation:none}}
`;

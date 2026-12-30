import type { SimEvent } from '../../contracts/sim';
import type { Applied, Applier, ViewHost } from '../section';
import { frame } from '../scripting/rules';
import { VALUES } from '../shape/interface';
import { type Menu, type MenusData, shape } from '../shape/menus';
import { inPlace } from './game/inplace';
import { MENU_CSS, MenuView, type Read } from './game/menus';
import { actsOf, readerOf } from './interface';

interface InputInner { setEnabled(v: boolean): void; touch: boolean; packed?: true }
/** Eigene Fenster über Eclipse: Anzeigen stehen immer, Fenster öffnen eine Taste, ein Knopf oder eine Blaupause. In der Gruppe sieht jeder dieselben Werte, Knöpfe melden sich beim Spielserver. */
export default {
  shape,
  mount(host: ViewHost): Applied<MenusData> {
    const doc = host.ui.ownerDocument, css = doc.createElement('style'), vals = new Map<string, Read>(), act = actsOf(host), read = readerOf(host), tidy: (() => void)[] = []; css.textContent = `${MENU_CSS}\n#ui>.sp-ui{z-index:6}#ui:not(.in-game)>.sp-ui{display:none}#ui>.sp-ui{--back:#0b0a10;--panel:#1b1724;--accent:#d9b36a;font-family:var(--text)}#ui>.sp-ui .sp-menu:not(.hud)>.sp>.sp-box{border:2px solid #a88548}#ui>.sp-ui .sp-button,#ui>.sp-ui .sp-card{background:#17141c;border:2px solid #a88548;color:var(--moon);font-family:var(--text)}#ui>.sp-ui :is(.sp-button,.sp-card):is(:hover,:focus-visible){border-color:#ffd27a}`; css.dataset.pack = 'menus';
    let data: Readonly<MenusData> = shape.empty(), view: MenuView | null = null, before = ''; const input = () => (host.app as unknown as { input: InputInner }).input;
    /** Solange ein Fenster offen ist, bekommt das Spiel keine Eingaben. Die Oberfläche schaltet sie selbst oft um, darum gilt die Sperre an der Quelle. */
    let wanted = true, real: ((v: boolean) => void) | null = null; const windows = () => view?.shown.filter((m) => m.role !== 'hud') ?? [], lock = () => { real?.(wanted && !windows().length); rest(windows().some((m) => m.stops)); };
    /** Allein hält ein Fenster auf Wunsch die Welt an; ohne Ereignis, denn sonst ginge das Pausenmenü auf */ let resting = false; const rest = (on: boolean) => { const a = host.app as unknown as { paused: boolean; alone: boolean }; if (on && a.alone && !a.paused) { a.paused = true; resting = true; } else if (!on && resting) { a.paused = false; resting = false; } };
    const hold = (on: boolean) => { const i = input(); if (on && !real) { real = i.setEnabled.bind(i); i.setEnabled = (v) => { wanted = v; lock(); }; } else if (!on && real) { delete (i as Partial<InputInner>).setEnabled; i.setEnabled(wanted); real = null; } };
    const own = (n: string): Read | null => { const v = frame.data.values.find((x) => x.name === n); if (!v) return null; const kept = v.save ? host.app.profile.story?.own?.[n] : undefined; return shown(kept ?? v.value); }, shown = (v: string | number | boolean): Read => ({ text: typeof v === 'boolean' ? (v ? 'ja' : 'nein') : typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : v, n: Number(v) || 0 });
    const value = (n: string): Read | null => { const v = vals.get(n) ?? own(n); if (v) return n === 'zeit' ? { ...v, text: `${Math.floor(Math.ceil(v.n) / 60)}:${String(Math.ceil(v.n) % 60).padStart(2, '0')}` } : v; if (Object.hasOwn(VALUES, n)) { const r = read(n); return { text: r.text, n: Number(r.text) || 0 }; } if (n === 'maxhp') { const s = host.app.session; return { text: '', n: s?.state.actors.find((a) => a.id === s.localId)?.stats.maxHp ?? 1 }; } return ['punkte', 'leben', 'zeit', 'runde'].includes(n) ? { text: '0', n: 0 } : null; };
    const show = (m: Menu | string) => { view?.show(m); lock(); }, close = (id: string) => { view?.hide(id); lock(); };
    const start = () => {
      if (view) return; doc.head.append(css); view = new MenuView(host.ui, {
        value, t: (s) => s, picture: (id) => data.images[id]?.url ?? '', tone: (n) => { if (n) host.audio.ui('click'); }, choices: () => null, touch: () => input().touch, set: () => {},
        press(menu, b, given) {
          host.app.command({ cmd: 'act', what: 'knopf', name: `${menu.id}.${b.id}`, down: true }); void given;
          if (b.with?.startsWith('spiel:')) { close(menu.id); act(b.with.slice(6)); return; } if (b.task === 'open' && b.with) show(b.with); else if (b.task === 'close' || b.task === 'resume') close(menu.id); else if (b.task === 'title') { close(menu.id); act('title'); } else if (b.task === 'pause') act('panel:pause');
        },
      }); hold(true);
      const key = (e: KeyboardEvent) => { if (e.code !== 'Escape' || !windows().length) return; e.preventDefault(); e.stopImmediatePropagation(); close(windows().at(-1)!.id); }, w = doc.defaultView!; w.addEventListener('keydown', key, true); tidy.push(() => w.removeEventListener('keydown', key, true));
      tidy.push(host.on('frame', () => { const playing = host.app.screen === 'game' && !!host.app.session; if (!playing) { if (view!.shown.length) { view!.clear(); lock(); } return; } for (const m of data.menus) if (m.role === 'hud' && !view!.has(m.id)) view!.show(m, true); view!.update(); }), host.on('world', () => { vals.clear(); view!.clear((m) => m.role === 'hud'); lock(); }), host.on('sim', hear));
      inPlace.action = (id) => { const m = data.menus.find((x) => x.action === id); if (!m || m.role === 'hud') return false; if (view!.has(m.id)) close(m.id); else show(m); return true; }; inPlace.covered = () => windows().length > 0;
    };
    const stop = () => { if (!view) return; rest(false); for (const f of tidy.splice(0)) f(); view.dispose(); view = null; hold(false); css.remove(); vals.clear(); inPlace.action = () => false; inPlace.covered = () => false; };
    const hear = (e: SimEvent) => { if (e.type !== 'script' || (e.playerId !== undefined && e.playerId !== host.app.session?.localId)) return; if (e.what === 'wert') vals.set(e.name, e.v !== undefined ? shown(e.v) : shown(e.text === 'true' ? true : e.text === 'false' ? false : e.text ?? '')); else if (e.what === 'fenster') { if (e.v) show(e.name); else close(e.name); } };
    const apply = () => { const on = frame.data.kind !== 'own' && data.menus.length > 0, key = on ? JSON.stringify(data) : ''; if (key === before) return; before = key; if (!on) stop(); else { start(); view!.use(data); lock(); } }; frame.heard.add(apply);
    return { set(d) { data = d; apply(); } };
  },
} satisfies Applier<MenusData>;

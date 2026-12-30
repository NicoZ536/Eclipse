import { type ActionId, type SettingsSave } from '../../contracts/meta';
import type { Actor } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';
import { defaultSettings } from '../../meta/profile';
import type { Applied, Applier, ViewHost } from '../section';
import { frame } from '../scripting/rules';
import { type Action, type ControlsData, shape } from '../shape/controls';
import { inPlace } from './game/inplace';
import { Rig } from './game/rig';

interface InputInner { enabled: boolean; touch: boolean; applySettings(s: SettingsSave): void }
interface CameraInner { cam: ViewHost['THREE']['PerspectiveCamera']['prototype']; yaw: number; focus: { x: number; z: number }; zoom: number; update(s: GameSession | null, dt: number): void }
const CSS = `#ui>.pack-thumbs{position:absolute;z-index:5;left:max(12px,env(safe-area-inset-left));top:38%;display:none;flex-direction:column;gap:10px}#ui.in-game.touch>.pack-thumbs{display:flex}#ui.busy>.pack-thumbs{visibility:hidden}.pack-thumbs button{width:52px;height:52px;border-radius:50%;border:2px solid #0b0a10;background:var(--c);color:#fff;font:700 19px/1 var(--text);text-shadow:0 1px 2px #000;opacity:.88;touch-action:none}.pack-thumbs button.on{opacity:1;scale:.93}`;
/** Steuerung und Kamera in Eclipse: neue Vorgaben für unveränderte Tasten, eigene Aktionen und auf Wunsch eine andere Kamera. Ohne Angaben fasst nichts hiervon das Spiel an. */
export default {
  shape,
  mount(host: ViewHost): Applied<ControlsData> {
    const doc = host.ui.ownerDocument, win = doc.defaultView!, css = doc.createElement('style'), input = () => (host.app as unknown as { input: InputInner }).input, playing = () => host.app.screen === 'game' && !!host.app.session && (input().enabled || inPlace.covered()); let data: Readonly<ControlsData> = shape.empty(), before = ''; css.textContent = CSS; css.dataset.pack = 'controls';

    // ---- Vorgaben: Wer seine Taste selbst geändert hat, behält sie. Der Spielstand bleibt unberührt; gelesen wird eine Fassung mit den neuen Vorgaben.
    const usual = defaultSettings().keys, merged = (s: SettingsSave): SettingsSave => { const keys = { ...s.keys }; for (const [a, c] of Object.entries(data.keys) as [ActionId, string][]) if (keys[a] === usual[a]) keys[a] = c; return { ...s, keys }; };
    const tell = () => (host.app as unknown as { applySettings(): void }).applySettings(), bind = (on: boolean) => { const app = host.app as unknown as Record<string, unknown>; if (on) Object.defineProperty(app, 'settings', { configurable: true, get: () => merged(host.app.profile.settings) }); else delete app.settings; tell(); };

    // ---- Eigene Aktionen
    const held = new Set<string>(); let pads: ReadonlySet<number> = new Set(), box: HTMLElement | null = null, off: (() => void)[] = [];
    const press = (a: Action, down: boolean) => { if (down === held.has(a.id)) return; if (!down) { held.delete(a.id); host.app.command({ cmd: 'act', what: 'taste', name: a.id, down: false }); return; } if (!playing()) return; held.add(a.id); if (inPlace.action(a.id) || !inPlace.covered()) host.app.command({ cmd: 'act', what: 'taste', name: a.id, down: true }); };
    const byKey = (code: string, down: boolean) => { let hit = false; for (const a of data.actions) if (a.keys.some((l) => l.includes(code))) { hit = true; press(a, down); } return hit; }, typing = (t: EventTarget | null) => !!(t as Element | null)?.matches?.('input,textarea,select,[contenteditable]');
    const listen = () => {
      const on = <K extends keyof WindowEventMap>(t: K, fn: (e: WindowEventMap[K]) => void) => { win.addEventListener(t, fn); off.push(() => win.removeEventListener(t, fn)); };
      on('keydown', (e) => { if (e.repeat || e.ctrlKey || e.metaKey || typing(e.target)) return; if (byKey(e.code, true) && playing()) e.preventDefault(); }); on('keyup', (e) => byKey(e.code, false)); on('mousedown', (e) => { if (e.target instanceof win.HTMLCanvasElement) byKey(`Mouse${e.button}`, true); }); on('mouseup', (e) => byKey(`Mouse${e.button}`, false)); on('blur', () => { for (const a of data.actions) press(a, false); });
      if (data.actions.some((a) => a.pad.length)) off.push(host.on('frame', () => { const p = [...(win.navigator.getGamepads?.() ?? [])].find((x) => x?.connected); if (!p) return; const down = new Set(p.buttons.flatMap((b, i) => (b.pressed || b.value > 0.35 ? [i] : []))); for (const a of data.actions) for (const i of a.pad) if (down.has(i) !== pads.has(i)) press(a, down.has(i)); pads = down; }));
      if (data.actions.some((a) => a.touch)) { box = doc.createElement('div'); box.className = 'pack-thumbs'; for (const a of data.actions) if (a.touch) { const b = doc.createElement('button'); b.type = 'button'; b.textContent = a.touch.sign; b.style.setProperty('--c', a.touch.color); b.setAttribute('aria-label', a.name); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.classList.add('on'); press(a, true); }); const up = () => { b.classList.remove('on'); press(a, false); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); box.append(b); } host.ui.append(box); doc.head.append(css); }
    };
    const quiet = () => { for (const f of off.splice(0)) f(); held.clear(); box?.remove(); box = null; css.remove(); };

    // ---- Kamera
    let mine: { rig: Rig; undo(): void } | null = null; const inner = () => (host.render as unknown as { rig?: CameraInner }).rig;
    const film = (on: boolean) => {
      if (!on) { mine?.undo(); mine = null; return; } if (mine) { mine.rig.snap(); return; } const c = inner(); if (!c) return; const update = c.update, { yaw } = c, { fov } = c.cam, rig = new Rig(); let last: unknown = null;
      /* Die Kamera des Spiels rechnet weiter: Blickpunkt, Beben und Zoom stammen von ihr. Danach stellt sich die eigene an ihren Platz. */
      c.update = (s, dt) => {
        update.call(c, s, dt); const set = data.camera, me = s?.state.actors.find((a: Actor) => a.id === s.localId); if (!set || !s || !me || (host as { view?: { free: boolean } }).view?.free) { if (s && c.yaw !== yaw) c.yaw = yaw; return; } if (last !== s) { last = s; rig.snap(); } rig.zoom = Math.min(set.zoom[1], Math.max(set.zoom[0], c.zoom));
        const e = rig.update(set, { x: c.focus.x, y: 0, z: c.focus.z, rot: (me.facing * 180) / Math.PI, spread: 0 }, dt); c.yaw = e.yaw + Math.PI; c.cam.position.set(e.x, Math.max(0.4, e.y), e.z); c.cam.up.set(0, 1, 0); if (set.pitch > 88 && set.kind !== 'fixed') c.cam.up.set(-Math.sin(e.yaw), 0, -Math.cos(e.yaw)); c.cam.lookAt(e.tx, e.ty, e.tz); if (c.cam.fov !== set.fov) { c.cam.fov = set.fov; c.cam.updateProjectionMatrix(); } c.cam.updateMatrixWorld();
      };
      mine = { rig, undo() { c.update = update; c.yaw = yaw; c.cam.fov = fov; c.cam.up.set(0, 1, 0); c.cam.updateProjectionMatrix(); } };
    };
    const apply = () => {
      const on = frame.data.kind !== 'own', key = on ? JSON.stringify(data) : ''; if (key === before) return; const was = before ? (JSON.parse(before) as ControlsData) : shape.empty(), now = on ? data : shape.empty(); before = key; if (JSON.stringify(was.keys) !== JSON.stringify(now.keys)) bind(Object.keys(now.keys).length > 0);
      quiet(); if (now.actions.length) listen(); film(!!now.camera);
    }; frame.heard.add(apply);
    return { set(d) { data = d; apply(); } };
  },
} satisfies Applier<ControlsData>;

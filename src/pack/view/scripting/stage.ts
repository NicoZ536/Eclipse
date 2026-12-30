/**
 * Zeigt, was Blaupausen stehen lassen (src/pack/scripting/stage): Lichter, Wetter, Anzeigen, Abblende, Kamera, Dauerklänge und Titel.
 * Liegt nur im Bild und ändert nie eine Regel. Mit jeder neuen Welt beginnt es leer.
 */
import type { SimEvent } from '../../../contracts/sim';
import type { EnvModule } from '../../../render/environment/types';
import type { QualitySettings } from '../../../render/quality';
import { themeOf, type Theme } from '../../../render/environment/theme';
import { createWeather } from '../../../render/environment/weather';
import type { ViewHost } from '../../section';

type Event = Extract<SimEvent, { type: 'script' }>;
interface Lamp { x: number; z: number; y: number; color: string; power: number; r: number; flicker: boolean; actor?: number }
interface Hum { x?: number; z?: number; sound: string; db: number; gap: number; t: number }
/** Innenteile des Bilds, an die ein Paket sonst nicht herankommt */
interface Inside { rig?: { cam: ViewHost['THREE']['PerspectiveCamera']['prototype']; focus: { x: number; z: number }; update(s: unknown, dt: number): void; staged?: true }; lights?: { hold(x: number, y: number, z: number, color: string, power: number, range?: number): void }; env?: { root: ViewHost['THREE']['Group']['prototype']; field: { heightAt(x: number, z: number): number }; retint(): void } | null; q: QualitySettings; u: never; tex: never }
export interface StageView { hear(e: Event): void; frame(dt: number): void; clear(): void; dispose(): void }

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d), str = (v: unknown, d = '') => (typeof v === 'string' ? v : d), hue = (v: unknown, d: string) => (/^#[0-9a-f]{6}$/i.test(str(v)) ? str(v) : d);
const CSS = `
.bp-hud{position:absolute;inset:0;pointer-events:none;z-index:6;font-family:inherit;color:#f4efe2}
.bp-at{position:absolute;display:flex;flex-direction:column;gap:6px;max-width:min(46vw,420px)}
.bp-top{top:calc(var(--st, 0px) + 9.4rem);left:50%;transform:translateX(-50%);align-items:center}.bp-left{top:max(150px,22vh);left:max(18px,env(safe-area-inset-left))}.bp-right{top:max(210px,30vh);right:max(18px,env(safe-area-inset-right));align-items:flex-end}
.bp-middle{top:38%;left:50%;transform:translate(-50%,-50%);align-items:center}.bp-bottom{bottom:max(150px,20vh);left:50%;transform:translateX(-50%);align-items:center}.bp-corner{bottom:max(150px,20vh);left:max(18px,env(safe-area-inset-left))}
.bp-item{padding:4px 12px;border-radius:5px;background:#14121acc;border:1px solid #d9b36a55;font-size:clamp(14px,1.05vw,18px);line-height:1.3;text-shadow:0 1px 2px #000}.bp-item b{font-weight:700;font-variant-numeric:tabular-nums}
.bp-bar{min-width:190px}.bp-bar i{display:block;height:9px;margin:3px 0 2px;border-radius:3px;background:#0008;border:1px solid #0009;overflow:hidden}.bp-bar i::before{content:'';display:block;height:100%;width:calc(var(--k)*100%);background:var(--c);transition:width .25s}
.bp-fade{position:absolute;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity linear}
.bp-title{position:absolute;left:50%;top:26%;transform:translateX(-50%);z-index:7;text-align:center;pointer-events:none;width:min(90vw,900px);text-shadow:0 2px 10px #000,0 0 2px #000;animation:bp-in .6s both}.bp-title b{display:block;font-size:clamp(26px,3.6vw,54px);line-height:1.15;color:#f6e6bd;font-weight:700}.bp-title span{display:block;margin-top:6px;font-size:clamp(15px,1.4vw,21px)}.bp-title.out{opacity:0;transition:opacity .6s}
@keyframes bp-in{from{opacity:0;letter-spacing:.06em}}@media (prefers-reduced-motion:reduce){.bp-title{animation:none}.bp-bar i::before{transition:none}}`;
const SPOTS = ['top', 'left', 'right', 'middle', 'bottom', 'corner'];

export function stageView(host: ViewHost, play: (name: string, db: number, at?: { x: number; z: number }) => void): StageView {
  const doc = host.ui.ownerDocument, inside = host.render as unknown as Inside, lamps = new Map<string, Lamp>(), hums = new Map<string, Hum>(), items = new Map<string, HTMLElement>(); let hud: HTMLElement | null = null, fade: HTMLElement | null = null, title: HTMLElement | null = null, titleT = 0, sheet: HTMLStyleElement | null = null, time = 0;
  const lens = { k: 1, x: 0, z: 0, w: 0, to: { k: 1, x: 0, z: 0, w: 0 }, s: 1, actor: undefined as number | undefined };
  const make = (cls: string, into: HTMLElement) => { const e = doc.createElement('div'); e.className = cls; into.append(e); return e; };
  const dress = () => { if (!sheet) { sheet = doc.createElement('style'); sheet.textContent = CSS; doc.head.append(sheet); } };
  const actor = (id: number | undefined) => (id === undefined ? undefined : host.app.session?.state.actors.find((a) => a.id === id));

  // ---- Anzeigen
  const show = (name: string, d: Record<string, unknown> | undefined) => {
    items.get(name)?.remove(); items.delete(name); if (!d) { if (!items.size) { hud?.remove(); hud = null; } return; } dress(); hud ??= make('bp-hud', host.ui); const at = SPOTS.includes(str(d.at)) ? str(d.at) : 'top', box = hud.querySelector<HTMLElement>(`.bp-${at}`) ?? make(`bp-at bp-${at}`, hud), e = doc.createElement('div'), label = str(d.label), c = hue(d.color, '#f4efe2');
    e.className = 'bp-item'; e.dataset.hud = name; if (d.kind === 'bar') { e.classList.add('bp-bar'); e.textContent = label; const bar = doc.createElement('i'); bar.style.setProperty('--k', String(Math.min(1, Math.max(0, num(d.k, 0))))); bar.style.setProperty('--c', c); e.append(bar); }
    else { e.textContent = label ? `${label}${str(d.value) ? ': ' : ''}` : ''; const b = doc.createElement('b'); b.textContent = str(d.value); b.style.color = c; e.append(b); }
    box.append(e); items.set(name, e);
  };
  /** Ändert einen vorhandenen Balken weich, statt ihn neu zu bauen */
  const update = (name: string, d: Record<string, unknown> | undefined) => { const e = items.get(name), bar = e?.querySelector('i'); if (d?.kind === 'bar' && e && bar && e.parentElement?.classList.contains(`bp-${str(d.at)}`) && e.firstChild?.textContent === str(d.label)) { bar.style.setProperty('--k', String(Math.min(1, Math.max(0, num(d.k, 0))))); bar.style.setProperty('--c', hue(d.color, '#d9b36a')); return; } show(name, d); };

  // ---- Wetter: eigene Teilchen vor die Karte, ihre bleiben so lange unsichtbar
  let sky: { root: ViewHost['THREE']['Group']['prototype']; mod: EnvModule | null; hidden: { layers: { mask: number }; mask: number }[]; theme: Theme; was: Partial<Theme> } | null = null;
  /** Die Umgebung steht noch nicht: gleich noch einmal */ let wish: Record<string, unknown> | null = null;
  const clearSky = () => { if (!sky) return; sky.mod?.dispose(); sky.root.removeFromParent(); for (const h of sky.hidden) h.layers.mask = h.mask; for (const [k, v] of Object.entries(sky.was)) if (v === undefined) delete (sky.theme as unknown as Record<string, unknown>)[k]; else (sky.theme as unknown as Record<string, unknown>)[k] = v; sky = null; inside.env?.retint(); };
  const weather = (d: Record<string, unknown> | undefined) => {
    clearSky(); const { env } = inside, map = host.app.session?.map; wish = d && (!env || !map) ? d : null; if (!d || !env || !map) return; const { THREE } = host, theme = themeOf(map), root = new THREE.Group(), kind = str(d.kind), light = num(d.light, 1), was: Partial<Theme> = { moonI: theme.moonI, ambI: theme.ambI, fog: theme.fog, fogDeep: theme.fogDeep }; sky = { root, mod: null, hidden: [], theme, was };
    theme.moonI = (theme.moonI ?? 1) * light; theme.ambI = (theme.ambI ?? 1) * (0.4 + 0.6 * light); const fog = hue(d.fog, ''); if (fog) { theme.fog = fog; theme.fogDeep = `#${new THREE.Color(fog).multiplyScalar(0.45).getHexString()}`; } env.retint();
    if (!kind) return; for (const o of env.root.children) if (o.name === 'Wetter' && o.renderOrder === 6) { sky.hidden.push({ layers: o.layers, mask: o.layers.mask }); o.layers.mask = 0; }
    env.root.add(root); sky.mod = createWeather({ root, map, field: env.field as never, theme: { ...theme, weather: kind as Theme['weather'], weatherAmt: num(d.amount, 1) }, q: inside.q, u: inside.u, tex: inside.tex, occluders: null as never, material: () => { throw new Error('Wetter braucht kein Weltmaterial.'); }, place() {}, light() {} }); for (const o of root.children) if (o.renderOrder !== 6) o.visible = false;
  };

  // ---- Kamera: nach der eigenen Rechnung des Spiels ein Stück näher, weiter oder woanders hin
  const hookLens = () => { const { rig } = inside; if (!rig || rig.staged) return; rig.staged = true; const next = rig.update.bind(rig); rig.update = (s, dt) => {
    next(s, dt); if ((host as { view?: { free: boolean } }).view?.free) return; const a = actor(lens.actor); if (a) { lens.to.x = a.x; lens.to.z = a.z; } const e = 1 - Math.exp((-3 * dt) / Math.max(0.05, lens.s)); lens.k += (lens.to.k - lens.k) * e; lens.w += (lens.to.w - lens.w) * e; if (lens.to.w) { const fresh = lens.w < 0.02; lens.x = fresh ? lens.to.x : lens.x + (lens.to.x - lens.x) * Math.min(1, e * 2); lens.z = fresh ? lens.to.z : lens.z + (lens.to.z - lens.z) * Math.min(1, e * 2); }
    if (lens.w < 0.001 && Math.abs(lens.k - 1) < 0.001) return; const { cam, focus } = rig, dx = (lens.x - focus.x) * lens.w, dz = (lens.z - focus.z) * lens.w, fx = focus.x, fz = focus.z; cam.position.set(fx + (cam.position.x - fx) * lens.k + dx, cam.position.y * lens.k, fz + (cam.position.z - fz) * lens.k + dz); focus.x += dx; focus.z += dz; cam.updateMatrixWorld(); }; };

  const clear = () => { lamps.clear(); hums.clear(); hud?.remove(); hud = null; items.clear(); fade?.remove(); fade = null; title?.remove(); title = null; wish = null; clearSky(); Object.assign(lens, { k: 1, w: 0, actor: undefined }); Object.assign(lens.to, { k: 1, w: 0 }); };
  return {
    clear, dispose() { clear(); sheet?.remove(); sheet = null; },
    hear(e) { if (e.what === 'reset') { clear(); return; }
      const d = e.data; switch (e.what) {
        case 'light': if (d) lamps.set(e.name, { x: num(e.x, 0), z: num(e.z, 0), y: num(d.y, 1.8), color: hue(d.color, '#ffcf80'), power: num(d.power, 12), r: num(d.r, 8), flicker: d.flicker === true, ...(e.actorId === undefined ? {} : { actor: e.actorId }) }); else lamps.delete(e.name); return;
        case 'loop': if (d) hums.set(e.name, { ...(e.x === undefined ? {} : { x: e.x, z: e.z! }), sound: str(d.sound), db: num(d.db, 0), gap: Math.max(0.2, num(d.gap, 2)), t: 0 }); else hums.delete(e.name); return;
        case 'hud': update(e.name, d); return; case 'weather': weather(d); return;
        case 'fade': { dress(); const on = d?.on === true; if (!on && !fade) return; const f = (fade ??= make('bp-fade', host.ui)); if (on) f.style.background = hue(d?.color, '#000000'); f.style.transitionDuration = `${num(e.v, 0.8)}s`; void f.offsetWidth; f.style.opacity = on ? '1' : '0'; return; }
        case 'title': { dress(); title?.remove(); const t = (title = make('bp-title', host.ui)), b = doc.createElement('b'); b.textContent = e.name; t.append(b); if (str(d?.sub)) { const s = doc.createElement('span'); s.textContent = str(d?.sub); t.append(s); } titleT = num(e.v, 4); return; }
        case 'zoom': hookLens(); lens.s = num(e.v, 1); lens.actor = d ? e.actorId : undefined; Object.assign(lens.to, d ? { k: Math.min(2, Math.max(0.4, num(d.k, 1))), ...(e.x === undefined ? { w: 0 } : { x: e.x, z: e.z!, w: 1 }) } : { k: 1, w: 0 }); return;
        default: return;
      }
    },
    frame(dt) {
      time += dt; if (wish && inside.env) weather(wish); const { lights, env } = inside; for (const l of lamps.values()) { const a = actor(l.actor); if (a) { l.x = a.x; l.z = a.z; } lights?.hold(l.x, (env?.field.heightAt(l.x, l.z) ?? 0) + l.y, l.z, l.color, l.power * (l.flicker ? 0.82 + 0.18 * Math.sin(time * 11 + l.x) * Math.sin(time * 7.3 + l.z) : 1), l.r); }
      for (const h of hums.values()) if ((h.t -= dt) <= 0) { h.t = h.gap; play(h.sound, h.db, h.x === undefined ? undefined : { x: h.x, z: h.z! }); }
      if (sky?.mod) { const f = inside.rig?.focus; if (f) sky.mod.update?.(dt, f as never, null, inside.rig!.cam); for (const o of sky.root.children) if (o.renderOrder !== 6) o.visible = false; }
      if (title && (titleT -= dt) <= 0) { const t = title; title = null; t.classList.add('out'); setTimeout(() => t.remove(), 700); }
    },
  };
}

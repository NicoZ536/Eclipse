import type { Actor } from '../../../contracts/sim';
import { BTN } from '../../../contracts/sim';
import type { ClassId, EnemyId } from '../../../contracts/ids';
import type { World } from '../../../sim/World';
import { InteractableHandlers } from '../../../sim/registry';
import { toWorld } from '../../../input/deck';
import { buildSetup } from '../../../meta/setup';
import type { Kit } from '../../game/kit';
import type { LoadOptions } from './shape';
import { type Bot, makeBot, wayTo } from './game/bot';
import { profileFor, stronger } from './game/hero';
import { SilentRun } from './game/load';

export interface UiFlaw { panel: string; text: string }
export interface TestsPart {
  profile(cls: string, level: number): unknown; /** Macht den laufenden Helden stärker, über denselben Weg wie neue Ausrüstung */ strengthen(k: number): void; /** Räume bleiben leer */ quiet(w: World): void;
  bot(): Bot; hold(dir: string, action: string, on: boolean): void; /** Schritt auf ein Ziel zu */ steer(to: string, x: number, z: number): { left: number; lost: boolean };
  spawn(type: string, count: number, dist: number): void; use(thing: number, by?: number): void;
  shot(width: number): string; compare(a: string, b: string): Promise<{ share: number; picture: string }>; ui(panels: string[]): Promise<UiFlaw[]>;
  silent(o: LoadOptions, seed: number): SilentRun; firstQuest(region: string): string;
}
const WAYS: Record<string, [number, number]> = { n: [0, 1], no: [1, 1], o: [1, 0], so: [1, -1], s: [0, -1], sw: [-1, -1], w: [-1, 0], nw: [-1, 1] };

export default (kit: Kit): TestsPart => {
  const world = (): World => { if (!kit.world) throw new Error('Es läuft keine Szene. Setze „Szene starten“ davor.'); return kit.world; }, me = (): Actor => { const a = world().actor(kit.session!.localId); if (!a) throw new Error('Der Spieler ist nicht in der Welt.'); return a; };
  const press = (mx: number, mz: number, buttons: number, aim?: { x: number; z: number }, targetId = 0) => { const a = me(); world().inputs.set(a.id, { seq: 0, mx, mz, aimX: aim?.x ?? a.x + Math.sin(a.facing) * 4, aimZ: aim?.z ?? a.z + Math.cos(a.facing) * 4, buttons, targetId }); };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  return {
    profile: (cls, level) => profileFor(cls as ClassId, level), quiet: (w) => { w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); },
    strengthen(k) { const c = kit.app.character; if (c && k !== 1) world().command(kit.session!.localId, { cmd: 'setup', setup: stronger(buildSetup(kit.app.profile, c), k) }); },
    bot: () => makeBot(world(), [me()]),
    hold(dir, action, on) { const d = WAYS[dir], v = d ? toWorld(d[0], d[1], kit.render.yaw) : { x: 0, z: 0 }, n = Math.hypot(v.x, v.z) || 1; press(v.x / n, v.z / n, on && action ? BTN[action as keyof typeof BTN] ?? 0 : 0); },
    steer(to, x, z) {
      const w = world(), a = me(); let goal: { x: number; z: number } | null = null;
      if (to === 'point') goal = { x, z }; else if (to === 'goal') goal = w.state.run.goal; else if (to === 'foe') goal = w.state.actors.filter((f) => f.team === 'foes' && !f.dead).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0] ?? null;
      else { const here = w.map.rooms.find((r) => r.type === 'start')!, next = w.map.rooms.find((r) => r.type !== 'secret' && here.links.includes(r.id)); goal = next ?? null; }
      if (!goal) { press(0, 0, 0); return { left: Infinity, lost: true }; } const p = wayTo(w, a, goal), left = Math.hypot(goal.x - a.x, goal.z - a.z); if (!p) { press(0, 0, 0); return { left, lost: true }; } const d = Math.hypot(p.x - a.x, p.z - a.z) || 1; press((p.x - a.x) / d, (p.z - a.z) / d, 0, p); return { left, lost: false };
    },
    spawn(type, count, dist) { const w = world(), a = me(); for (let i = 0; i < count; i++) { const an = a.facing + (count === 1 ? 0 : (i / count) * Math.PI * 2); w.spawnEnemy(type as EnemyId, a.x + Math.sin(an) * dist, a.z + Math.cos(an) * dist, { level: a.level, look: 'emerge', roomId: Math.max(0, w.room(a.x, a.z)) }); } },
    use(thing, by) { const w = world(), t = w.state.interactables.find((i) => i.id === thing), a = by === undefined ? me() : w.actor(by); if (!t) throw new Error(`Das Objekt ${thing} gibt es nicht.`); if (!a) throw new Error('Diese Figur gibt es nicht.'); const h = InteractableHandlers.find(t.kind); if (!h) throw new Error('Damit lässt sich nichts anfangen.'); if (h.canUse && !h.canUse(w, t, a)) throw new Error('Das geht gerade nicht.'); h.use(w, t, a); },
    shot(width) { const c = kit.parts.gl.domElement, k = Math.min(1, width / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d')!.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.85); },
    async compare(a, b) {
      const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Das Vergleichsbild ist beschädigt.')); i.src = src; }), [x, y] = await Promise.all([load(a), load(b)]), W = 320, H = Math.round((W * x.height) / x.width); if (Math.abs(x.width / x.height - y.width / y.height) > 0.02) throw new Error('Das Bild hat ein anderes Seitenverhältnis als das Vergleichsbild. Stelle im Fenster „Spiel“ eine feste Bildgröße ein.');
      const read = (i: HTMLImageElement) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0, W, H); return g.getImageData(0, 0, W, H); }, p = read(x), q = read(y); let n = 0;
      for (let i = 0; i < p.data.length; i += 4) { const d = Math.max(Math.abs(p.data[i]! - q.data[i]!), Math.abs(p.data[i + 1]! - q.data[i + 1]!), Math.abs(p.data[i + 2]! - q.data[i + 2]!)); if (d > 40) { n++; q.data[i] = 255; q.data[i + 1] = 60; q.data[i + 2] = 60; } else for (let k = 0; k < 3; k++) q.data[i + k] = q.data[i + k]! * 0.45; }
      const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d')!.putImageData(q, 0, 0); return { share: (n / (W * H)) * 100, picture: o.toDataURL('image/jpeg', 0.8) };
    },
    async ui(panels) {
      const flaws: UiFlaw[] = [], doc = document.documentElement, look = (panel: string) => {
        const told = new Set<string>(), add = (text: string) => { if (!told.has(text)) { told.add(text); flaws.push({ panel, text }); } }, W = innerWidth, H = innerHeight, label = (e: Element) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || e.className || e.tagName).toString().trim().replace(/\s+/g, ' ').slice(0, 50);
        for (const e of kit.ui.querySelectorAll<HTMLElement>('*')) {
          if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const scrolls = !!e.closest('[data-keep]') || (() => { for (let p = e.parentElement; p && p !== kit.ui; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY + s.overflowX)) return true; } return false; })();
          if (e.matches('button, [role=button], input, select') && !scrolls && (r.left < -2 || r.top < -2 || r.right > W + 2 || r.bottom > H + 2)) add(`Knopf „${label(e)}“ ragt aus dem Bild`);
          if (e instanceof HTMLImageElement && e.complete && e.src && !e.naturalWidth) add(`Bild fehlt: ${e.src.split('/').pop()}`);
          if (!e.children.length && e.textContent?.trim() && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 0 && !e.title) { const s = getComputedStyle(e); if (s.overflowX === 'hidden' || s.overflowX === 'clip') add(`Text abgeschnitten: „${label(e)}“`); }
        }
      };
      const was = doc.classList.contains('editing'), esc = () => { for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, { key: 'Escape', code: 'Escape', bubbles: true })); }; doc.classList.remove('editing');
      try { look('Anzeige'); for (const p of panels) { (kit.app as unknown as { emit(t: string, e: unknown): void }).emit('panel', p); await wait(700); if (!kit.app.uiBusy?.()) { flaws.push({ panel: p, text: 'Das Fenster geht nicht auf' }); continue; } look(p); for (let i = 0; i < 4 && kit.app.uiBusy?.(); i++) { esc(); await wait(350); } if (kit.app.uiBusy?.()) flaws.push({ panel: p, text: 'Das Fenster lässt sich nicht mit Escape schließen' }); } } finally { doc.classList.toggle('editing', was); }
      return flaws;
    },
    silent: (o, seed) => new SilentRun(kit, o, seed), firstQuest: (region) => { const q = kit.catalog.quests.find((x) => x.region === region); if (!q) throw new Error('In diesem Gebiet gibt es keinen Auftrag.'); return q.id; },
  };
};

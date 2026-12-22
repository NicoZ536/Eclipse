import type { GameSession, InputApi, RenderApi } from '../contracts/app';
import type { SettingsSave, ActionId } from '../contracts/meta';
import { BTN, type PlayerInput } from '../contracts/sim';
/** Basis: Tastatur/Maus. Paket „UI & Eingabe“ ergänzt Touch, Gamepad, Zielsystem. */
export function createInput(canvas: HTMLCanvasElement, _ui: HTMLElement): InputApi {
  const held = new Set<string>(); let s: SettingsSave | null = null, enabled = true, mx = 0, my = 0, seq = 0; const subs: ((a: any) => void)[] = [];
  addEventListener('keydown', (e) => { if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); if (e.repeat) return; held.add(e.code); for (const a of ['inventory', 'character', 'map', 'menu'] as const) if (s?.keys[a] === e.code) subs.forEach((f) => f(a)); });
  addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (e) => held.add('Mouse' + e.button)); addEventListener('pointerup', (e) => held.delete('Mouse' + e.button)); addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const on = (a: ActionId) => enabled && !!s && held.has(s.keys[a]);
  return {
    touch: matchMedia('(pointer: coarse)').matches, onAction: (f) => subs.push(f), setEnabled: (v) => { enabled = v; }, applySettings: (v) => { s = v; },
    sample(_g: GameSession, r: RenderApi): PlayerInput {
      const x = +on('right') - +on('left'), y = +on('up') - +on('down'), l = Math.hypot(x, y) || 1, c = Math.cos(r.yaw), n = Math.sin(r.yaw), g = r.screenToGround(mx, my); let b = 0;
      const map: [ActionId, number][] = [['attack', BTN.attack], ['heavy', BTN.heavy], ['guard', BTN.guard], ['dodge', BTN.dodge], ['sprint', BTN.sprint], ['ability1', BTN.a1], ['ability2', BTN.a2], ['ability3', BTN.a3], ['ability4', BTN.a4], ['ultimate', BTN.ult], ['interact', BTN.interact], ['potion', BTN.potion], ['special', BTN.special]]; for (const [a, v] of map) if (on(a)) b |= v;
      // yaw = Richtung, in die die Kamera blickt: vorwärts (sin, cos), rechts (-cos, sin)
      return { seq: ++seq, mx: (n * y - c * x) / l, mz: (c * y + n * x) / l, aimX: g.x, aimZ: g.z, buttons: b, targetId: 0 };
    },
  };
}

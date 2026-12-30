import type { Kit } from '../../game/kit';
import { type EnvData, needsBuild } from '../../../pack/shape/environment';

export interface ComparePart {
  /** Zeigt nacheinander zwei Fassungen des Projekts in der laufenden Szene, vom selben Standpunkt und im selben Augenblick, und hält beide als Bild fest. Danach ist alles wie vorher. */
  shoot(now: Record<string, object>, list: readonly Record<string, object>[], step?: (i: number) => void): Promise<HTMLCanvasElement[]>;
}
interface Scene { redraw: { readonly working: boolean; request(): void } }
interface States { capture(): unknown; restoreNow(s: never): unknown }
/** Länger wartet niemand auf den Nachbau einer Karte (ms) */ const MOST = 25_000;
const built = (b: Record<string, object>) => JSON.stringify(Object.entries((b.environment as EnvData | undefined)?.scenes ?? {}).map(([k, e]) => [k, Object.entries(e).filter(([q]) => needsBuild(q)).sort()]).filter(([, l]) => l!.length));
export default (kit: Kit): ComparePart => {
  const frame = () => new Promise<void>((ok) => { const off = kit.on('frame', () => { off(); ok(); }); });
  /** Wartet, bis die Umgebung nachgebaut ist und das Bild ein paar Mal gezeichnet wurde. */
  const settled = async () => { const { redraw } = kit.part<Scene>('scene'), t = performance.now(); for (let i = 0; i < 6; i++) await frame(); while (redraw.working && performance.now() - t < MOST) await frame(); for (let i = 0; i < 14; i++) await frame(); };
  const photo = () => new Promise<HTMLCanvasElement>((ok) => { const off = kit.on('frame', () => { off(); const g = kit.parts.gl.domElement, c = document.createElement('canvas'), k = Math.min(1, 1600 / g.width); c.width = Math.round(g.width * k); c.height = Math.round(g.height * k); c.getContext('2d')!.drawImage(g, 0, 0, c.width, c.height); ok(c); }); });
  return {
    async shoot(now, list, step) {
      if (!kit.world) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); const { clock, view, pack } = kit, was = { paused: clock.paused, overlay: view.overlay.visible, free: view.free, pose: { ...view.pose } }, states = kit.part<States>('states'), lage = states.capture(), ids = [...new Set([now, ...list].flatMap((b) => Object.keys(b)))], put = (b: Record<string, object>, from: Record<string, object>) => { for (const id of ids) if (b[id] && JSON.stringify(b[id]) !== JSON.stringify(from[id])) pack.set(id, structuredClone(b[id])!); /* Wetter und Bewuchs entstehen erst mit einer neu gebauten Umgebung */ if (built(b) !== built(from)) kit.part<Scene>('scene').redraw.request(); }, out: HTMLCanvasElement[] = []; let shown = now;
      clock.paused = true; if (!view.free) view.takeOver(); view.overlay.visible = false;
      try { for (const [i, b] of list.entries()) { step?.(i); put(b, shown); shown = b; await settled(); out.push(await photo()); } } finally { put(now, shown); if (list.length) states.restoreNow(lage as never); view.overlay.visible = was.overlay; Object.assign(view.pose, was.pose); view.free = was.free; clock.paused = was.paused; } return out;
    },
  };
};

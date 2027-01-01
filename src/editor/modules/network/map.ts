import type { LevelMap } from '../../../contracts/sim';
import { drag, h } from '../../ui/dom';
import { num } from '../../ui/chart';
import type { Bench, Seat } from './game/bench';
import { prefs } from '../../core/prefs';
import { Wheel, slide } from '../../core/wheel';

/** Farbe je Platz: 0 = Host */ export const SEAT_COLORS = ['#e6e1d6', '#338ced', '#e76624', '#00a888'] as const;
/** Karte von oben: wo der Host die Figuren führt und wo der gewählte Mitspieler sie sieht */
export interface SyncMap { el: HTMLElement; draw(): void; dispose(): void }
export function syncMap(o: { bench(): Bench | null; seat(): Seat | null; /** Klick auf eine Stelle */ point(x: number, z: number): void; /** Tasten, solange die Karte den Fokus hat */ hand(mx: number, mz: number, roll: boolean): void }): SyncMap {
  const canvas = h<HTMLCanvasElement>('canvas', { tabindex: '0', role: 'img', 'aria-label': 'Karte von oben: Figuren beim Host und beim Mitspieler' }), hint = h('p.ed-dim'), area = h('div.nw-map', canvas), el = h('div', area, hint), g = canvas.getContext('2d')!; let scale = 14, asked = 0, ground: { map: LevelMap; image: HTMLCanvasElement } | null = null, shift = { x: 0, z: 0 }; const held = new Set<string>();
  const base = (m: LevelMap) => { if (ground?.map === m) return ground.image; const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; const q = c.getContext('2d')!, d = q.createImageData(m.w, m.h); for (let i = 0; i < m.solid.length; i++) { const v = m.solid[i] ? 18 : 46; d.data.set([v, v - 1, v + 6, 255], i * 4); } q.putImageData(d, 0, 0); ground = { map: m, image: c }; return c; };
  const view = () => { const s = o.seat(), a = s?.client?.state.actors.find((x) => x.id === s.client!.localId) ?? s?.link.player; return { x: (a?.x ?? 0) + shift.x, z: (a?.z ?? 0) + shift.z, w: area.clientWidth, h: area.clientHeight }; };
  const paint = () => {
    asked = 0; const b = o.bench(), s = o.seat(), v = view(); if (!canvas.isConnected || !v.w) return; const d = Math.min(3, devicePixelRatio || 1), W = Math.round(v.w * d), H = Math.round(v.h * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.w, v.h); if (!b || !s) return;
    const X = (x: number) => v.w / 2 + (x - v.x) * scale, Z = (z: number) => v.h / 2 + (z - v.z) * scale, m = b.world.map; g.imageSmoothingEnabled = false; g.drawImage(base(m), X(0), Z(0), m.w * scale, m.h * scale); g.font = "12px 'Alegreya Sans', system-ui, sans-serif"; g.textAlign = 'center'; const color = SEAT_COLORS[s.slot]!; let worst = 0;
    for (const q of s.gaps) {
      const foe = q.kind === 'enemy', r = Math.max(4, 0.45 * scale); if (q.host) { g.beginPath(); g.arc(X(q.host.x), Z(q.host.z), r + 2.5, 0, 7); g.strokeStyle = q.state === 'missing' ? '#e0705f' : '#e6e1d6'; g.lineWidth = 1.5; g.setLineDash(q.state === 'missing' ? [3, 3] : []); g.stroke(); g.setLineDash([]); }
      if (q.seen) { g.beginPath(); g.arc(X(q.seen.x), Z(q.seen.z), r, 0, 7); g.fillStyle = q.own ? color : foe ? '#e0705f' : '#7fb98a'; g.globalAlpha = q.state === 'extra' ? 0.4 : 0.9; g.fill(); g.globalAlpha = 1; } if (q.host && q.seen) { g.beginPath(); g.moveTo(X(q.host.x), Z(q.host.z)); g.lineTo(X(q.seen.x), Z(q.seen.z)); g.strokeStyle = '#d9b36a'; g.lineWidth = 2; g.stroke(); } if (!foe && q.host) { g.fillStyle = '#e6e1d6'; g.fillText(q.name, X(q.host.x), Z(q.host.z) - r - 6); } if (q.off > worst && !q.far) worst = q.off;
      if (q.off > 0.3 && q.seen && !q.far) { g.fillStyle = '#d9b36a'; g.fillText(`${num(q.off, 1)} m`, X(q.seen.x), Z(q.seen.z) + r + 13); }
    }
    hint.textContent = s.client?.ready ? `Ring: beim Host · Punkt: bei ${s.name} · Strich: Unterschied in diesem Augenblick (größte Abweichung zur selben Weltzeit ${num(worst, 2)} m)` : `${s.name} steht noch in keiner Welt.`;
  };
  const draw = () => { if (!asked) asked = requestAnimationFrame(paint); }, press = () => o.hand((held.has('d') || held.has('arrowright') ? 1 : 0) - (held.has('a') || held.has('arrowleft') ? 1 : 0), (held.has('s') || held.has('arrowdown') ? 1 : 0) - (held.has('w') || held.has('arrowup') ? 1 : 0), held.has(' '));
  const fingers = new Wheel(); canvas.addEventListener('wheel', (e) => { e.preventDefault(); slide(fingers, e, prefs.now.nav.device, (dx, dy) => { shift = { x: shift.x - dx / scale, z: shift.z - dy / scale }; }, (k) => { scale = Math.max(2, Math.min(60, scale * k)); }); draw(); }, { passive: false }); canvas.addEventListener('dblclick', () => { shift = { x: 0, z: 0 }; scale = 14; draw(); });
  canvas.addEventListener('pointerdown', (e) => { if (e.button > 1) return; e.preventDefault(); canvas.focus({ preventScroll: true }); const from = { ...shift }, r = canvas.getBoundingClientRect(), at = { x: e.clientX - r.left, z: e.clientY - r.top }, v = view(); let moved = false; drag(e, (dx, dz) => { if (!moved && Math.hypot(dx, dz) < 4) return; moved = true; shift = { x: from.x - dx / scale, z: from.z - dz / scale }; draw(); }, (canceled) => { if (!moved && !canceled && e.button === 0) o.point(v.x + (at.x - v.w / 2) / scale, v.z + (at.z - v.h / 2) / scale); }); });
  canvas.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (!/^([wasd ]|arrow\w+)$/.test(k) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); held.add(k); press(); }); canvas.addEventListener('keyup', (e) => { if (held.delete(e.key.toLowerCase())) press(); }); canvas.addEventListener('blur', () => { if (held.size) { held.clear(); press(); } });
  const sizes = new ResizeObserver(draw); sizes.observe(area); return { el, draw, dispose() { sizes.disconnect(); cancelAnimationFrame(asked); } };
}
